import type { Permission, PortalServices, PortalSession } from '../domain'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import { browserMockStorage, readMockRecord, withMockLock, writeMockRecord, type MockStoragePort } from '../mockStorage'
import { totals, validateBook, type Snapshot } from '../partner/model'

export const partnerManagementKey='foxnance.demo-partner-management.v1'
export const partnerManagementEvent='foxnance:partner-management-changed'
export const reviewStates=['none','flagged','restriction_requested','suspension_requested','reactivation_requested'] as const
export type PartnerReviewState=typeof reviewStates[number]
export type PartnerAction='flag'|'restrict'|'suspend'|'reactivate'|'note'
export type PartnerEvent={id:string;partnerId:string;actor:string;at:string;action:PartnerAction
  previous:PartnerReviewState;next:PartnerReviewState;reason:string}
type Store={schema:1;version:number;partnerId:string|null;state:PartnerReviewState;events:PartnerEvent[]}
export type PartnerQuery={search?:string;status?:string;from?:string;to?:string;sort?:'name'|'reference'|'date'|'status'
  direction?:'asc'|'desc';page?:number;size?:number;category?:string;flag?:string}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const states:Record<Exclude<PartnerAction,'note'>,PartnerReviewState>={
  flag:'flagged',restrict:'restriction_requested',suspend:'suspension_requested',reactivate:'reactivation_requested'
}
export const partnerActionLabels:Record<PartnerAction,string>={flag:'Flag for review',restrict:'Request restriction',
  suspend:'Request suspension',reactivate:'Request reactivation',note:'Add private note'}
const validDate=(v:unknown):v is string=>typeof v==='string' && Number.isFinite(Date.parse(v))
const validReason=(v:unknown):v is string=>typeof v==='string' && v.trim().length>=8 && v.trim().length<=500
const statusValues=['Not enrolled','Pending','Active','Restricted','Rejected','Suspended']
function allowed(state:PartnerReviewState,action:PartnerAction) {
  return action==='note' || (action==='reactivate'?state!=='none' && state!=='reactivation_requested':
    action==='flag'?state==='none':state!=='restriction_requested' && state!=='suspension_requested')
}
// A local change token detects stale dialogs. Server versions must replace this in production.
function revision(snapshot:Snapshot) {
  const text=JSON.stringify([snapshot.profile,snapshot.clients,snapshot.network,snapshot.commissions,
    snapshot.links.map(({id,name,created,active})=>({id,name,created,active}))])
  let hash=2166136261
  for(let i=0;i<text.length;i++) hash=Math.imul(hash^text.charCodeAt(i),16777619)
  return String(hash>>>0)
}
export function validatePartnerSnapshot(s:Snapshot,owner:string) {
  if(s.profile.owner!==owner || !s.profile.id || !statusValues.includes(s.profile.status) ||
    !validDate(s.profile.enrolled) || !Array.isArray(s.links)) throw new Error('Partner ownership is unavailable.')
  validateBook(s.profile.id,s)
  const links=new Set(s.links.map(c=>c.id))
  const referrals=new Set(s.clients.map(c=>c.id))
  const affiliates=new Set(s.network.map(a=>a.id))
  if(links.size!==s.links.length || s.links.some(c=>!c.id || !validDate(c.created)) ||
    s.clients.some(c=>!c.id || !validDate(c.date) || !links.has(c.campaign)) ||
    s.network.some(a=>!a.id || a.id===s.profile.id || referrals.has(a.id) || !validDate(a.date) ||
      !['Active','Pending'].includes(a.status) || !Number.isSafeInteger(a.referrals) || a.referrals<0) ||
    s.commissions.some(c=>!c.id || !c.event || !validDate(c.date)) ||
    [...affiliates].includes(s.profile.id)) throw new Error('Invalid partner relationships.')
  return totals(s.commissions)
}
export function createPartnerManagement(session:PortalSession,services:PortalServices,storage:()=>MockStoragePort|null=browserMockStorage) {
  const owner=demoProfile('CLIENT').id
  function auth(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,permission) || session.user.id!==demoProfile('SUPER_ADMIN').id)
      throw new Error('Partner management access required.')
  }
  function readStore():Store {
    const {raw}=readMockRecord(storage,partnerManagementKey)
    const s:Store=raw?JSON.parse(raw):{schema:1,version:0,partnerId:null,state:'none',events:[]}
    if(s.schema!==1 || !Number.isSafeInteger(s.version) || s.version!==s.events?.length ||
      !reviewStates.includes(s.state) || !Array.isArray(s.events) ||
      (s.version>0 && !s.partnerId) || new Set(s.events.map(e=>e.id)).size!==s.events.length ||
      s.events.some((e,i)=>!e || !uuid.test(e.id) || e.partnerId!==s.partnerId ||
        e.actor!==demoProfile('SUPER_ADMIN').id || !validDate(e.at) || !validReason(e.reason) ||
        !(e.action==='note' || Object.hasOwn(states,e.action)) || !reviewStates.includes(e.previous) ||
        !reviewStates.includes(e.next) || e.next!==(e.action==='note'?e.previous:states[e.action]) ||
        e.previous!==(s.events[i+1]?.next??'none') || !allowed(e.previous,e.action)) ||
      s.state!==(s.events[0]?.next??'none')) throw new Error('Partner management records are invalid.')
    return s
  }
  async function source(signal:AbortSignal) {
    auth('partners:view',signal)
    const snapshot=await services.partner.read(owner,signal)
    const sums=validatePartnerSnapshot(snapshot,owner)
    return {snapshot,sums}
  }
  async function get(id:string,signal:AbortSignal) {
    const {snapshot,sums}=await source(signal)
    if(snapshot.profile.id!==id) return null
    const store=readStore()
    const p=snapshot.profile
    return {snapshot,sums,store:store.partnerId===id?store:{...store,state:'none' as const},revision:revision(snapshot),
      profile:{id:p.id,name:p.name,code:p.code,status:p.status,enrolled:p.enrolled},
      referrals:new Set(snapshot.clients.map(c=>c.id)).size,affiliates:snapshot.network.length}
  }
  function page<T extends {id:string}>(rows:T[],q:PartnerQuery,search:(r:T)=>string,date:(r:T)=>string,status:(r:T)=>string) {
    const term=q.search?.trim().toLowerCase()??''
    if(q.from && !validDate(q.from) || q.to && !validDate(q.to) || q.from && q.to && q.from>q.to) throw new Error('Invalid date range.')
    const items=rows.filter(r=>(!term || search(r).toLowerCase().includes(term)) && (!q.status || status(r)===q.status) &&
      (!q.from || date(r).slice(0,10)>=q.from) && (!q.to || date(r).slice(0,10)<=q.to))
    const value=(r:T)=>q.sort==='date'?date(r):q.sort==='status'?status(r):q.sort==='name'?search(r):r.id
    items.sort((a,b)=>(q.direction==='desc'?-1:1)*value(a).localeCompare(value(b)) || a.id.localeCompare(b.id))
    const size=[10,25,50].includes(q.size??10)?q.size??10:10,pages=Math.max(1,Math.ceil(items.length/size))
    const current=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
    return {items:items.slice((current-1)*size,current*size),total:items.length,page:current,pages}
  }
  return {
    async list(q:PartnerQuery,signal:AbortSignal) {
      const {snapshot,sums}=await source(signal),store=readStore(),p=snapshot.profile
      const row={id:p.id,name:p.name,code:p.code,status:p.status,enrolled:p.enrolled,
        referrals:new Set(snapshot.clients.map(c=>c.id)).size,affiliates:snapshot.network.length,
        review:store.partnerId===p.id?store.state:'none' as PartnerReviewState}
      const result=page([row],q,r=>[r.id,r.name,r.code].join(' '),r=>r.enrolled,r=>r.status)
      return {...result,summary:{total:1,active:Number(p.status==='Active'),referrals:row.referrals,approved:sums.Approved,paid:sums.Paid}}
    },
    async detail(id:string,signal:AbortSignal) {
      const r=await get(id,signal)
      return r?{profile:r.profile,ownerId:owner,ownerReference:demoProfile('CLIENT').clientReference,
        referrals:r.referrals,affiliates:r.affiliates,sums:r.sums,review:r.store.state,
        actions:(Object.keys(partnerActionLabels) as PartnerAction[]).filter(a=>allowed(r.store.state,a)),
        version:r.store.version,revision:r.revision}:null
    },
    async referrals(id:string,q:PartnerQuery,signal:AbortSignal) {
      const r=await get(id,signal)
      if(!r) return null
      const rows=r.snapshot.clients.filter(c=>!q.flag || q.flag==='verified' && c.verified ||
        q.flag==='funded' && c.funded || q.flag==='active' && c.active).map(c=>({...c,status:c.active?'Active':'Inactive'}))
      return page(rows,q,c=>[c.id,c.partner,c.campaign].join(' '),c=>c.date,c=>c.status)
    },
    async network(id:string,q:PartnerQuery,signal:AbortSignal) {
      const r=await get(id,signal)
      return r?page(r.snapshot.network,q,a=>[a.id,a.name,a.parent].join(' '),a=>a.date,a=>a.status):null
    },
    async commissions(id:string,q:PartnerQuery,signal:AbortSignal) {
      const r=await get(id,signal)
      return r?page(r.snapshot.commissions.filter(c=>!q.category || c.category===q.category)
        .map(c=>({...c,history:hasPermission(session,'partners:history:view')?c.history:[]})),q,
        c=>[c.id,c.event,c.client,c.category].join(' '),c=>c.date,c=>c.status):null
    },
    async campaigns(id:string,signal:AbortSignal) {
      const r=await get(id,signal)
      return r?r.snapshot.links.map(({id,name,created,active})=>({id,name,created,active})):null
    },
    async history(id:string,signal:AbortSignal) {
      auth('partners:history:view',signal)
      const r=await get(id,signal)
      return r?r.store.events.filter(e=>e.partnerId===id):null
    },
    async manage(id:string,command:{operationId:string;expectedVersion:number;sourceRevision:string;action:PartnerAction;reason:string},signal:AbortSignal) {
      const permission=command.action==='note'?'partners:notes:create':'partners:review'
      auth(permission,signal)
      if(!uuid.test(command.operationId) || !validReason(command.reason) ||
        !(command.action==='note' || Object.hasOwn(states,command.action))) throw new Error('Enter a valid reason (8–500 characters).')
      return withMockLock(partnerManagementKey,async()=> {
        const {snapshot}=await source(signal)
        if(snapshot.profile.id!==id || revision(snapshot)!==command.sourceRevision) throw new Error('Partner changed. Reload before continuing.')
        signal.throwIfAborted()
        const store=readStore()
        if(store.events.some(e=>e.id===command.operationId)) throw new Error('Operation already submitted.')
        if(store.version!==command.expectedVersion || store.partnerId && store.partnerId!==id) throw new Error('Partner changed. Reload before continuing.')
        if(!allowed(store.state,command.action)) throw new Error('This administrative action is unavailable.')
        const next=command.action==='note'?store.state:states[command.action]
        const event:PartnerEvent={id:command.operationId,partnerId:id,actor:session.user.id,at:new Date().toISOString(),
          action:command.action,previous:store.state,next,reason:command.reason.trim()}
        writeMockRecord(storage()!,partnerManagementKey,{schema:1,version:store.version+1,partnerId:id,state:next,events:[event,...store.events]})
        if(typeof window!=='undefined') window.dispatchEvent(new Event(partnerManagementEvent))
        return event
      })
    }
  }
}
