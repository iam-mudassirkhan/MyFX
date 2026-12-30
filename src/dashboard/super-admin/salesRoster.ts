import type { Permission, PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { demoProfile } from '../demoProfile'
import { browserMockStorage, withMockLock, type MockStoragePort } from '../mockStorage'

export const salesStoreKey='foxnance.demo-sales-team.v1'
export const salesEvent='foxnance:sales-team-changed'
export const salesStatuses=['active','restricted','suspended','pending','cancelled'] as const
export type SalesStatus=typeof salesStatuses[number]
export const salesStatusLabel:Record<SalesStatus,string>={active:'Active',restricted:'Restricted',suspended:'Suspended',pending:'Pending invitation',cancelled:'Invitation cancelled'}
export type SalesEvent={
  id:string; representativeId:string; actor:string; at:string
  action:'invite'|'edit'|'status'|'resend'; previous:string|null; next:string|null; reason?:string
}
export type SalesRepresentative={
  id:string; reference:string; name:string; email:string; source:'registered'|'simulated'
  status:SalesStatus; createdAt:string|null; version:number; history:SalesEvent[]
}
export type SalesProfile=Omit<SalesRepresentative,'history'>
export const salesProfile=(r:SalesRepresentative):SalesProfile=>({id:r.id,reference:r.reference,name:r.name,email:r.email,
  source:r.source,status:r.status,createdAt:r.createdAt,version:r.version})
export type SalesRepresentativeInfo=Pick<SalesRepresentative,'id'|'name'|'reference'|'status'>
export const salesInfo=(r:SalesRepresentative):SalesRepresentativeInfo=>({id:r.id,name:r.name,reference:r.reference,status:r.status})
export type SalesCommand={operationId:string;expectedVersion:number} & (
  | {action:'edit';name:string}
  | {action:'status';status:SalesStatus;reason:string}
  | {action:'resend'}
)
export type SalesInvitation={operationId:string;name:string;email:string;reason?:string}
export const validSalesName=(v:unknown):v is string=>typeof v==='string' && v.trim().length>=2 && v.trim().length<=80 &&
  !Array.from(v).some(c=>c.charCodeAt(0)<32 || c.charCodeAt(0)===127)
const validReason=(v:unknown):v is string=>typeof v==='string' && v.trim().length>=3 && v.trim().length<=500 &&
  !Array.from(v).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))
export const fictionalSalesEmail=(v:unknown):v is string=>typeof v==='string' && v.length<=254 &&
  /^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@(?:example\.(?:com|org|net)|[a-z0-9-]+\.test)$/i.test(v)
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const date=(v:unknown):v is string=>typeof v==='string' && Number.isFinite(Date.parse(v))
const status=(v:unknown):v is SalesStatus=>salesStatuses.some(s=>s===v)
export function salesTransition(from:SalesStatus,to:SalesStatus) {
  const allowed:Record<SalesStatus,readonly SalesStatus[]>={active:['restricted','suspended'],restricted:['active','suspended'],
    suspended:['active'],pending:['active','cancelled'],cancelled:[]}
  return allowed[from]?.includes(to) ?? false
}
function seed():SalesRepresentative[] {
  return [
    {id:demoProfile('SALES_AGENT').id,reference:'SALES-DEMO-01',name:'Demo Sales & Marketing',email:'sales@foxnance.com',source:'registered',status:'active',createdAt:null,version:0,history:[]},
    {id:'sample-sales-02',reference:'SALES-DEMO-02',name:'Avery North',email:'avery.north@example.com',source:'simulated',status:'active',createdAt:null,version:0,history:[]},
    {id:'sample-sales-03',reference:'SALES-DEMO-03',name:'Morgan Vale',email:'morgan.vale@example.com',source:'simulated',status:'active',createdAt:null,version:0,history:[]},
  ]
}
type Store={schema:1;records:SalesRepresentative[]}
export function readSalesRoster(storage:()=>MockStoragePort|null=browserMockStorage):Store {
  let raw:string|null
  try {const port=storage();if(!port) throw Error();raw=port.getItem(salesStoreKey)} catch {throw new Error('Sales storage is unavailable.')}
  if(raw===null) return {schema:1,records:seed()}
  let s:Store
  try {s=JSON.parse(raw) as Store} catch {throw new Error('Sales records are invalid.')}
  const originals=seed()
  if(!s || s.schema!==1 || !Array.isArray(s.records) || s.records.length<originals.length || s.records.some(r=>{
    if(!r || typeof r.id!=='string' || typeof r.reference!=='string' || !validSalesName(r.name) || typeof r.email!=='string' ||
      !status(r.status) || !['registered','simulated'].includes(r.source) || !(r.createdAt===null || date(r.createdAt)) ||
      !Number.isSafeInteger(r.version) || r.version<0 || !Array.isArray(r.history) || r.version!==r.history.length) return true
    const original=originals.find(x=>x.id===r.id)
    if(original) {
      if(r.reference!==original.reference || r.email!==original.email || r.source!==original.source || r.createdAt!==original.createdAt) return true
    } else if(!r.id.startsWith('sales-') || !uuid.test(r.id.slice(6)) || !/^SALES-[A-F0-9]{12}$/.test(r.reference) ||
      r.source!=='simulated' || !fictionalSalesEmail(r.email) || !date(r.createdAt)) return true
    return r.history.some(e=>!e || !uuid.test(e.id) || e.representativeId!==r.id || typeof e.actor!=='string' ||
      !date(e.at) || !['invite','edit','status','resend'].includes(e.action) ||
      !(e.previous===null || typeof e.previous==='string') || !(e.next===null || typeof e.next==='string') ||
      !(e.reason===undefined || validReason(e.reason)))
  }) || originals.some(o=>!s.records.some(r=>r.id===o.id)) ||
    new Set(s.records.map(r=>r.id)).size!==s.records.length ||
    new Set(s.records.map(r=>r.reference)).size!==s.records.length ||
    new Set(s.records.map(r=>r.email.toLowerCase())).size!==s.records.length ||
    new Set(s.records.flatMap(r=>r.history.map(e=>e.id))).size!==s.records.reduce((n,r)=>n+r.history.length,0))
    throw new Error('Sales records are invalid.')
  return s
}
export function createSalesRoster(session:PortalSession,storage:()=>MockStoragePort|null=browserMockStorage,
  notify=()=>{if(typeof window!=='undefined') window.dispatchEvent(new Event(salesEvent))}) {
  function authorize(p:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,p) || session.user.id!==demoProfile('SUPER_ADMIN').id) throw new Error('Sales management access required.')
  }
  function save(s:Store) {
    try {const port=storage();if(!port) throw Error();port.setItem(salesStoreKey,JSON.stringify(s))}
    catch {throw new Error('Sales changes could not be saved.')}
    notify()
  }
  function operation(id:string,s:Store) {
    if(typeof id!=='string' || !uuid.test(id)) throw new Error('Invalid operation reference.')
    if(s.records.some(r=>r.history.some(e=>e.id===id))) throw new Error('Operation already submitted.')
  }
  function append(r:SalesRepresentative,id:string,action:SalesEvent['action'],previous:string|null,next:string|null,reason?:string) {
    r.history.unshift({id,representativeId:r.id,actor:session.user.id,at:new Date().toISOString(),action,previous,next,...(reason?{reason:reason.trim()}:{})})
    r.version++
  }
  return {
    async list(signal:AbortSignal) {authorize('sales-team:view',signal);return readSalesRoster(storage).records},
    async invite(input:SalesInvitation,signal:AbortSignal) {
      authorize('sales-team:invite',signal)
      if(!validSalesName(input.name) || !fictionalSalesEmail(input.email?.trim()) ||
        !(input.reason===undefined || input.reason.trim()==='' || validReason(input.reason))) throw new Error('Enter a valid name and fictional email.')
      return withMockLock(salesStoreKey,()=>{
        signal.throwIfAborted()
        const s=readSalesRoster(storage);operation(input.operationId,s)
        const email=input.email.trim().toLowerCase()
        if(s.records.some(r=>r.email.toLowerCase()===email)) throw new Error('This email is already in the directory.')
        const id=crypto.randomUUID(), reference='SALES-'+id.replaceAll('-','').slice(0,12).toUpperCase()
        if(s.records.some(r=>r.id==='sales-'+id || r.reference===reference)) throw new Error('Reference collision. Retry the invitation.')
        const r:SalesRepresentative={id:'sales-'+id,reference,name:input.name.trim(),email,source:'simulated',status:'pending',
          createdAt:new Date().toISOString(),version:0,history:[]}
        append(r,input.operationId,'invite',null,'pending',input.reason?.trim() || undefined)
        s.records.push(r);save(s);return r
      })
    },
    async commit(id:string,command:SalesCommand,signal:AbortSignal) {
      authorize(command.action==='edit'?'sales-team:edit':'sales-team:manage-status',signal)
      return withMockLock(salesStoreKey,()=>{
        signal.throwIfAborted()
        const s=readSalesRoster(storage);operation(command.operationId,s)
        const r=s.records.find(x=>x.id===id)
        if(!r) throw new Error('Representative unavailable.')
        if(!Number.isSafeInteger(command.expectedVersion) || command.expectedVersion!==r.version) throw new Error('Representative changed in another session. Refresh and review.')
        if(command.action==='edit') {
          if(!validSalesName(command.name) || command.name.trim()===r.name) throw new Error('Enter a different valid display name.')
          const previous=r.name;r.name=command.name.trim();append(r,command.operationId,'edit',previous,r.name)
        } else if(command.action==='status') {
          if(!salesTransition(r.status,command.status)) throw new Error('Invalid status transition.')
          if(!validReason(command.reason)) throw new Error('Enter a reason of 3 to 500 characters.')
          const previous=r.status;r.status=command.status;append(r,command.operationId,'status',previous,r.status,command.reason)
        } else if(command.action==='resend') {
          if(r.status!=='pending') throw new Error('Only pending invitations can be resent.')
          append(r,command.operationId,'resend','pending','pending')
        } else throw new Error('Unknown action.')
        save(s);return r
      })
    },
  }
}
