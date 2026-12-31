import type { Permission, PortalServices, PortalSession } from '../domain'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import { browserMockStorage, readMockRecord, withMockLock, writeMockRecord, type MockStoragePort } from '../mockStorage'
import { promotionContext } from '../promotions/adapter'
import { campaignEvent, campaignStoreKey, dateValid, readCampaignCatalog, uuidPattern, validCampaign,
  type CampaignAction, type CampaignCatalog } from '../promotions/catalog'
import type { Campaign } from '../promotions/model'
import { availability, eligibility } from '../promotions/service'

export type CampaignFields=Pick<Campaign,'title'|'description'|'category'|'artwork'|'start'|'end'|'visibility'|'requirements'|'benefit'|'featured'> & {conditions:string[]}
export type PromotionCommand={operationId:string;expectedVersion:number;action:CampaignAction;id?:string;fields?:CampaignFields;reason:string}
export type PromotionQuery={search?:string;category?:string;status?:string;visibility?:string;from?:string;to?:string;sort?:'title'|'start'|'status';desc?:boolean;page?:number;size?:number}
const reasonValid=(s:unknown)=>typeof s==='string' && s.trim().length>=3 && s.trim().length<=500 &&
  !Array.from(s).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))
export function createPromotionManagement(session:PortalSession,services:PortalServices,
  storage:()=>MockStoragePort|null=browserMockStorage,clock=()=>new Date()) {
  function auth(p:Permission,s:AbortSignal) {
    s.throwIfAborted()
    if(!hasPermission(session,p) || session.user.id!==demoProfile('SUPER_ADMIN').id) throw Error('Promotion management access required.')
  }
  const read=()=>readCampaignCatalog(storage)
  const effective=(c:Campaign)=>availability(c,clock())
  function permitted(action:CampaignAction) {
    const p:Permission=action==='create'||action==='duplicate'?'promotions:create':action==='edit'?'promotions:edit':
      action==='approve_review'?'approvals:review':'promotions:manage-status'
    return p
  }
  function allowed(c:Campaign,action:CampaignAction,db:CampaignCatalog) {
    const state=effective(c), review=db.reviews.find(r=>r.campaignId===c.id)
    if(action==='edit') return state==='draft'||state==='paused'
    if(action==='request_review') return (state==='draft'||state==='paused') && !review && Date.parse(c.end)>=clock().getTime()
    if(action==='approve_review') return (state==='draft'||state==='paused') && review?.status==='pending'
    if(action==='publish') return state==='draft' && review?.status==='approved' && Date.parse(c.end)>=clock().getTime()
    if(action==='pause') return state==='active'||state==='scheduled'
    if(action==='resume') return state==='paused' && review?.status==='approved' &&
      Date.parse(c.start)<=clock().getTime() && Date.parse(c.end)>=clock().getTime()
    if(action==='cancel') return !['expired','cancelled'].includes(state)
    return false
  }
  function summarize(c:Campaign,db:CampaignCatalog) {return JSON.stringify({state:c.state,visibility:c.visibility,terms:c.terms.version,
    start:c.start,end:c.end,requirements:c.requirements,title:c.title,description:c.description,category:c.category,
    artwork:c.artwork,benefit:c.benefit,featured:c.featured??false,review:db.reviews.find(r=>r.campaignId===c.id)?.status??'none'})}
  async function participationData(signal:AbortSignal) {
    auth('promotions:participations:view',signal)
    return services.promotions.snapshot(demoProfile('CLIENT').id,signal)
  }
  return {
    async list(q:PromotionQuery,signal:AbortSignal) {
      auth('promotions:view',signal)
      const db=read(), rows=db.campaigns.map(c=>({...c,effective:effective(c)}))
      const snapshot=hasPermission(session,'promotions:participations:view')?await participationData(signal):null
      const counts=new Map<string,number>()
      snapshot?.participations.forEach(p=>counts.set(p.campaignId,(counts.get(p.campaignId)??0)+1))
      const term=q.search?.trim().toLowerCase()??''
      if(q.from && !dateValid(q.from) || q.to && !dateValid(q.to) || q.from && q.to && q.from>q.to) throw Error('Invalid date range.')
      const filtered=rows.filter(c=>(c.title+' '+c.id).toLowerCase().includes(term) &&
        (!q.category || c.category===q.category) && (!q.status || c.effective===q.status) &&
        (!q.visibility || c.visibility===q.visibility) && (!q.from || c.start.slice(0,10)>=q.from) && (!q.to || c.start.slice(0,10)<=q.to))
      const value=(c:typeof rows[number])=>q.sort==='start'?c.start:q.sort==='status'?c.effective:c.title
      filtered.sort((a,b)=>(q.desc?-1:1)*value(a).localeCompare(value(b))||a.id.localeCompare(b.id))
      const size=[10,25,50].includes(q.size??10)?q.size??10:10,pages=Math.max(1,Math.ceil(filtered.length/size))
      const page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
      return {items:filtered.slice((page-1)*size,page*size).map(c=>({...c,count:snapshot?counts.get(c.id)??0:null})),
        page,pages,total:filtered.length,version:db.version,summary:{total:rows.length,
          active:rows.filter(c=>c.effective==='active' && c.visibility==='public').length,
          scheduled:rows.filter(c=>c.effective==='scheduled' && c.visibility==='public').length,
          pending:snapshot?snapshot.participations.filter(p=>['requested','pending_review'].includes(p.status)).length:null,
          completed:snapshot?snapshot.participations.filter(p=>p.status==='completed').length:null}}
    },
    async detail(id:string,signal:AbortSignal) {
      auth('promotions:view',signal)
      const db=read(),c=db.campaigns.find(c=>c.id===id)
      if(!c) return null
      const context=await promotionContext(services,demoProfile('CLIENT').id,signal)
      return {campaign:c,effective:effective(c),version:db.version,review:db.reviews.find(r=>r.campaignId===id)??null,
        updated:db.events.filter(e=>e.campaignId===id).at(-1)?.at??null,
        terms:db.terms.filter(t=>t.campaignId===id),
        preview:eligibility({...c,visibility:'public'},'active',context,null),
        actions:(['edit','duplicate','request_review','approve_review','publish','pause','resume','cancel'] as CampaignAction[])
          .filter(a=>(a==='duplicate'||allowed(c,a,db)) && hasPermission(session,permitted(a))),
        history:hasPermission(session,'promotions:history:view')?db.events.filter(e=>e.campaignId===id).slice().reverse():null}
    },
    async participation(id:string,signal:AbortSignal) {
      auth('promotions:view',signal)
      const s=await participationData(signal),db=read()
      return s.participations.filter(p=>p.campaignId===id).map(p=>({
        id:p.id,client:demoProfile('CLIENT').clientReference??'Unavailable',status:p.status,acceptedAt:p.acceptedAt,
        termsVersion:p.termsVersion,history:p.history,benefit:s.benefits.find(b=>b.id===p.benefitId &&
          b.participationId===p.id && b.campaignId===id && b.owner===p.owner)??null,
        terms:db.terms.find(t=>t.id===p.termsId && t.version===p.termsVersion && t.campaignId===id)??null
      }))
    },
    async execute(cmd:PromotionCommand,signal:AbortSignal) {
      auth('promotions:view',signal)
      auth(permitted(cmd.action),signal)
      if(!uuidPattern.test(cmd.operationId) || !reasonValid(cmd.reason)) throw Error('Enter a reason of 3–500 characters.')
      return withMockLock(campaignStoreKey,()=>{
        signal.throwIfAborted()
        const db=read()
        if(db.events.some(e=>e.id===cmd.operationId)) throw Error('Operation already submitted.')
        if(db.version!==cmd.expectedVersion) throw Error('Campaigns changed. Close and reopen to review the latest version.')
        const original=db.campaigns.find(c=>c.id===cmd.id)
        if(cmd.action!=='create' && (!original || (cmd.action!=='duplicate' && !allowed(original,cmd.action,db))))
          throw Error('This campaign action is unavailable.')
        const at=clock().toISOString()
        const previous=original?summarize(original,db):'None'
        let c:Campaign,newTerms=false
        if(cmd.action==='create'||cmd.action==='duplicate'||cmd.action==='edit') {
          const f=cmd.action==='duplicate' && original?{...original,conditions:[...original.terms.conditions]}:cmd.fields
          if(!f || !Array.isArray(f.conditions)) throw Error('Campaign fields are required.')
          const id=cmd.action==='edit'?original!.id:'campaign-'+cmd.operationId
          if(cmd.action!=='edit' && db.campaigns.some(x=>x.id===id)) throw Error('Campaign reference already exists.')
          const conditions=f.conditions.map(x=>typeof x==='string'?x.trim():x)
          newTerms=cmd.action!=='edit'||JSON.stringify(conditions)!==JSON.stringify(original!.terms.conditions)
          const version=cmd.action==='edit'?db.terms.filter(t=>t.campaignId===id).length+1:1
          const terms=newTerms?{id:'terms-'+id+'-v'+version,campaignId:id,version:'demo-v'+version,effectiveAt:at,conditions}:original!.terms
          c={id,title:f.title?.trim(),description:f.description?.trim(),category:f.category,artwork:f.artwork,
            start:f.start,end:f.end,visibility:f.visibility,requirements:Object.fromEntries(Object.entries(f.requirements).filter(([,v])=>v!==undefined)),
            benefit:{kind:f.benefit.kind,description:f.benefit.description?.trim()},
            featured:f.featured,state:cmd.action==='edit'?original!.state:'draft',terms}
          if(!validCampaign(c)) throw Error('Check campaign fields, UTC dates, requirements and demonstration terms.')
          if(newTerms) db.terms.push(terms)
          db.reviews=db.reviews.filter(r=>r.campaignId!==id)
        } else {
          c={...original!}
          if(cmd.action==='request_review') db.reviews.push({campaignId:c.id,revision:db.version+1,status:'pending',reason:cmd.reason.trim()})
          else if(cmd.action==='approve_review') db.reviews=db.reviews.map(r=>r.campaignId===c.id?{...r,status:'approved'}:r)
          else {
            if(cmd.action==='publish'||cmd.action==='resume') c.state=Date.parse(c.start)>clock().getTime()?'scheduled':'active'
            else if(cmd.action==='pause') c.state='paused'
            else if(cmd.action==='cancel') c.state='cancelled'
            else throw Error('Unknown campaign action.')
            db.reviews=db.reviews.filter(r=>r.campaignId!==c.id)
          }
        }
        const index=db.campaigns.findIndex(x=>x.id===c.id)
        if(index<0) db.campaigns.push(c); else db.campaigns[index]=c
        const next=summarize(c,db)
        db.events.push({id:cmd.operationId,campaignId:c.id,actor:session.user.id,at,action:cmd.action,
          reason:cmd.reason.trim(),version:++db.version,previous,next})
        if(newTerms) db.events.push({id:crypto.randomUUID(),campaignId:c.id,actor:session.user.id,at,action:'terms_version',
          reason:cmd.reason.trim(),version:++db.version,previous:'None',next:c.terms.version})
        const {port}=readMockRecord(storage,campaignStoreKey)
        writeMockRecord(port,campaignStoreKey,db)
        if(typeof window!=='undefined') window.dispatchEvent(new Event(campaignEvent))
        return c.id
      })
    },
  }
}
