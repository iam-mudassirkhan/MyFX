import type { PortalSession, Permission } from '../domain'
import { hasPermission } from '../permissions'
import { demoProfile } from '../demoProfile'
import { browserMockStorage, withMockLock, type MockStoragePort } from '../mockStorage'

export const administratorStoreKey = 'foxnance.demo-administrator-management.v1'
export const administratorEvent = 'foxnance:administrator-management-changed'
export const administratorStatuses = ['pending','active','restricted','suspended','cancelled'] as const
export type AdministratorStatus = typeof administratorStatuses[number]
export const roleTemplates = [
  {id:'operations', name:'Operations Admin', scope:'Platform operations', permissions:['Operational review','Platform monitoring'], simulated:true},
  {id:'support', name:'Support Admin', scope:'Support operations', permissions:['Support review','Service monitoring'], simulated:true},
] as const
export type AdminTemplate = typeof roleTemplates[number]['id']
export type AdministratorEvent = {
  id:string; adminId:string; actor:string; at:string
  action:'invite'|'edit'|'status'|'role'|'resend'
  previous:string|null; next:string|null; reason?:string
}
export type Administrator = {
  id:string; reference:string; name:string; email:string
  source:'registered'|'simulated'; protected:boolean
  template:AdminTemplate|'super-admin'; status:AdministratorStatus
  createdAt:string|null; lastActivityAt:string|null
  assignedAt:string|null; assignedBy:string|null; version:number; history:AdministratorEvent[]
}
export type AdminQuery = {
  search?:string; status?:AdministratorStatus|''; template?:AdminTemplate|'super-admin'|''
  from?:string; to?:string; sort?:'reference'|'name'|'createdAt'|'status'|'template'
  direction?:'asc'|'desc'; page?:number; size?:number
}
export type AdministratorCommand = {operationId:string;expectedVersion:number} & (
  | {action:'edit';name:string}
  | {action:'status';status:AdministratorStatus;reason:string}
  | {action:'role';template:AdminTemplate;reason:string}
  | {action:'resend'}
)
export type Invitation = {operationId:string;name:string;email:string;template:AdminTemplate;reason?:string}
export const statusLabel:Record<AdministratorStatus,string> = {
  pending:'Pending invitation', active:'Active', restricted:'Restricted', suspended:'Suspended', cancelled:'Invitation cancelled',
}
export function templateLabel(id:Administrator['template']) {
  return id==='super-admin'?'Super Admin':roleTemplates.find(t=>t.id===id)?.name ?? 'Unavailable'
}
export function statusAllowed(from:AdministratorStatus,to:AdministratorStatus) {
  const transitions:Record<AdministratorStatus,readonly AdministratorStatus[]> = {
    pending:['active','cancelled'],active:['restricted','suspended'],restricted:['active','suspended'],
    suspended:['active'],cancelled:[],
  }
  return transitions[from]?.includes(to) ?? false
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const validDate = (v:unknown):v is string => typeof v==='string' && Number.isFinite(Date.parse(v))
const validName = (v:unknown):v is string => typeof v==='string' && v.trim().length>=2 && v.trim().length<=80 && !Array.from(v).some(c=>c.charCodeAt(0)<32 || c.charCodeAt(0)===127)
const validReason = (v:unknown):v is string => typeof v==='string' && v.trim().length>=3 && v.trim().length<=500 && !Array.from(v).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))
const validTemplate = (v:unknown):v is AdminTemplate => roleTemplates.some(t=>t.id===v)
const validStatus = (v:unknown):v is AdministratorStatus => administratorStatuses.some(s=>s===v)
export function fictionalEmail(v:unknown):v is string {
  return typeof v==='string' && v.length<=254 && /^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@(?:example\.(?:com|org|net)|[a-z0-9-]+\.test)$/i.test(v)
}
function seed():Administrator[] {
  const base=(id:string,reference:string,name:string,email:string,template:Administrator['template'],
    status:AdministratorStatus,source:Administrator['source'],createdAt:string|null,protect=false):Administrator=>({
    id,reference,name,email,template,status,source,protected:protect,createdAt,lastActivityAt:null,
    assignedAt:null,assignedBy:null,version:0,history:[],
  })
  return [
    base(demoProfile('SUPER_ADMIN').id,'SA-0001',demoProfile('SUPER_ADMIN').name,'superadmin@foxnance.com','super-admin','active','registered',null,true),
    base(demoProfile('ADMIN').id,'ADM-0001',demoProfile('ADMIN').name,'admin@foxnance.com','operations','active','registered',null),
    ...[
      ['Morgan Ellis','operations','active'],['Taylor Reed','support','active'],['Jordan Vale','operations','restricted'],
      ['Alex Rowan','support','suspended'],['Casey North','support','pending'],['Riley Stone','operations','pending'],
      ['Jamie West','operations','active'],['Avery Blake','support','cancelled'],
    ].map(([name,template,status],i)=>base('sample-admin-'+(i+1),'ADM-000'+(i+2),name,
      name.toLowerCase().replace(' ','.')+'@example.com',template as AdminTemplate,status as AdministratorStatus,
      'simulated','2025-02-'+String(i+1).padStart(2,'0')+'T12:00:00.000Z')),
  ]
}
type Store = {schema:1; records:Administrator[]}
export function createAdministratorManagement(session:PortalSession,
  storage:()=>MockStoragePort|null=browserMockStorage,
  notify=()=>{if(typeof window!=='undefined') window.dispatchEvent(new Event(administratorEvent))}) {
  function authorize(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if (!hasPermission(session,permission) || session.user.id!==demoProfile('SUPER_ADMIN').id)
      throw new Error('Administrator management access required.')
  }
  function read():Store {
    let raw:string|null
    try {
      const port=storage()
      if(!port) throw new Error()
      raw=port.getItem(administratorStoreKey)
    } catch {throw new Error('Administrator storage is unavailable.')}
    if(raw===null) return {schema:1,records:seed()}
    let s:Store
    try {s=JSON.parse(raw) as Store} catch {throw new Error('Administrator records are invalid.')}
    const originals=seed()
    if(!s || s.schema!==1 || !Array.isArray(s.records) || s.records.length<originals.length ||
      s.records.some(r=>{
        if(!r || typeof r.id!=='string' || typeof r.reference!=='string' || !validName(r.name) ||
          typeof r.email!=='string' || !validStatus(r.status) || !['registered','simulated'].includes(r.source) ||
          typeof r.protected!=='boolean' || !(validTemplate(r.template) || r.template==='super-admin') ||
          !(r.createdAt===null || validDate(r.createdAt)) || !(r.lastActivityAt===null || validDate(r.lastActivityAt)) ||
          !(r.assignedAt===null || validDate(r.assignedAt)) || !(r.assignedBy===null || typeof r.assignedBy==='string') ||
          !Number.isSafeInteger(r.version) || r.version<0 || !Array.isArray(r.history) || r.version!==r.history.length) return true
        const original=originals.find(x=>x.id===r.id)
        if(original) {
          if(r.reference!==original.reference || r.source!==original.source || r.protected!==original.protected ||
            r.email!==original.email || r.createdAt!==original.createdAt ||
            (original.protected && JSON.stringify(r)!==JSON.stringify(original)) ||
            (!original.protected && r.template==='super-admin')) return true
        } else if(!r.id.startsWith('invite-') || !uuid.test(r.id.slice(7)) || !/^ADM-[A-F0-9]{12}$/.test(r.reference) ||
          r.source!=='simulated' || r.protected || !validTemplate(r.template) || !fictionalEmail(r.email) || !validDate(r.createdAt)) return true
        return r.history.some(e=>!e || !uuid.test(e.id) || e.adminId!==r.id || typeof e.actor!=='string' ||
          !validDate(e.at) || !['invite','edit','status','role','resend'].includes(e.action) ||
          !(e.previous===null || typeof e.previous==='string') || !(e.next===null || typeof e.next==='string') ||
          !(e.reason===undefined || validReason(e.reason)))
      }) || originals.some(o=>!s.records.some(r=>r.id===o.id)) ||
      new Set(s.records.map(r=>r.id)).size!==s.records.length ||
      new Set(s.records.map(r=>r.reference)).size!==s.records.length ||
      new Set(s.records.map(r=>r.email.toLowerCase())).size!==s.records.length ||
      new Set(s.records.flatMap(r=>r.history.map(e=>e.id))).size!==s.records.reduce((n,r)=>n+r.history.length,0))
      throw new Error('Administrator records are invalid.')
    return s
  }
  function save(s:Store) {
    try {
      const port=storage()
      if(!port) throw new Error()
      port.setItem(administratorStoreKey,JSON.stringify(s))
    } catch {throw new Error('Administrator changes could not be saved.')}
    notify()
  }
  function operation(id:string,s:Store) {
    if(typeof id!=='string' || !uuid.test(id)) throw new Error('Invalid operation reference.')
    if(s.records.some(r=>r.history.some(e=>e.id===id))) throw new Error('Operation already submitted.')
  }
  function append(r:Administrator,operationId:string,action:AdministratorEvent['action'],
    previous:string|null,next:string|null,reason?:string) {
    r.history.unshift({id:operationId,adminId:r.id,actor:session.user.id,at:new Date().toISOString(),action,previous,next,
      ...(reason?{reason:reason.trim()}:{})})
    r.version++
  }
  function find(s:Store,id:string) {
    const r=s.records.find(x=>x.id===id)
    if(!r) throw new Error('Administrator unavailable.')
    return r
  }
  return {
    async list(q:AdminQuery,signal:AbortSignal) {
      authorize('admins:view',signal)
      const all=read().records
      const summary={total:all.length,active:all.filter(r=>r.status==='active').length,
        restricted:all.filter(r=>r.status==='restricted'||r.status==='suspended').length,
        pending:all.filter(r=>r.status==='pending').length}
      const term=(q.search ?? '').trim().toLowerCase()
      const rows=all.filter(r=>(!term || [r.name,r.reference,r.email].some(v=>v.toLowerCase().includes(term))) &&
        (!q.status || r.status===q.status) && (!q.template || r.template===q.template) &&
        (!q.from || !!r.createdAt && r.createdAt.slice(0,10)>=q.from) &&
        (!q.to || !!r.createdAt && r.createdAt.slice(0,10)<=q.to))
      const sort=q.sort ?? 'reference', direction=q.direction==='desc'?-1:1
      rows.sort((a,b)=>{
        const x=a[sort],y=b[sort]
        if(x===null && y!==null) return 1
        if(y===null && x!==null) return -1
        return direction*(x ?? '').localeCompare(y ?? '') || a.reference.localeCompare(b.reference)
      })
      const size=[10,25,50].includes(q.size ?? 10)?q.size ?? 10:10
      const pages=Math.max(1,Math.ceil(rows.length/size)), page=Math.min(pages,Math.max(1,Math.floor(q.page || 1)))
      return {items:rows.slice((page-1)*size,page*size),total:rows.length,page,pages,summary}
    },
    async get(id:string,signal:AbortSignal) {
      authorize('admins:view',signal)
      return read().records.find(r=>r.id===id) ?? null
    },
    async history(id:string,signal:AbortSignal) {
      authorize('admins:history:view',signal)
      return find(read(),id).history
    },
    async invite(input:Invitation,signal:AbortSignal) {
      authorize('admins:invite',signal)
      if(!validName(input.name) || !fictionalEmail(input.email?.trim()) || !validTemplate(input.template) ||
        !(input.reason===undefined || input.reason.trim()==='' || validReason(input.reason)))
        throw new Error('Enter a valid name, fictional email and approved role template.')
      return withMockLock(administratorStoreKey,()=>{
        signal.throwIfAborted()
        const s=read()
        operation(input.operationId,s)
        const email=input.email.trim().toLowerCase()
        if(s.records.some(r=>r.email.toLowerCase()===email)) throw new Error('This email is already in the directory.')
        const id=crypto.randomUUID()
        // Twelve hexadecimal characters keep references short and unique.
        const ref='ADM-'+id.replaceAll('-','').slice(0,12).toUpperCase()
        if(s.records.some(r=>r.reference===ref || r.id==='invite-'+id)) throw new Error('Reference collision. Retry the invitation.')
        const r:Administrator={id:'invite-'+id,reference:ref,name:input.name.trim(),email,template:input.template,
          status:'pending',source:'simulated',protected:false,createdAt:new Date().toISOString(),lastActivityAt:null,
          assignedAt:new Date().toISOString(),assignedBy:session.user.id,version:0,history:[]}
        append(r,input.operationId,'invite',null,'pending',input.reason?.trim() || undefined)
        if(!r.history[0].reason) delete r.history[0].reason
        s.records.push(r);save(s)
        return r
      })
    },
    async commit(id:string,command:AdministratorCommand,signal:AbortSignal) {
      const permission:Permission=command.action==='edit'?'admins:edit':command.action==='role'?'admins:assign-role':'admins:manage-status'
      authorize(permission,signal)
      return withMockLock(administratorStoreKey,()=>{
        signal.throwIfAborted()
        const s=read()
        operation(command.operationId,s)
        const r=find(s,id)
        if(r.protected) throw new Error('The Super Admin identity is protected.')
        if(!Number.isSafeInteger(command.expectedVersion) || command.expectedVersion!==r.version)
          throw new Error('Administrator changed in another session. Refresh and review.')
        if(command.action==='edit') {
          if(!validName(command.name) || command.name.trim()===r.name) throw new Error('Enter a different valid display name.')
          const previous=r.name;r.name=command.name.trim();append(r,command.operationId,'edit',previous,r.name)
        } else if(command.action==='status') {
          if(!statusAllowed(r.status,command.status)) throw new Error('Invalid status transition.')
          if(!validReason(command.reason)) throw new Error('Enter a reason of 3 to 500 characters.')
          const previous=r.status;r.status=command.status;append(r,command.operationId,'status',previous,r.status,command.reason)
        } else if(command.action==='role') {
          if(!validTemplate(command.template) || r.template===command.template || !['active','restricted','suspended','pending'].includes(r.status))
            throw new Error('This role assignment is unavailable.')
          if(!validReason(command.reason)) throw new Error('Enter a reason of 3 to 500 characters.')
          const previous=r.template;r.template=command.template;r.assignedAt=new Date().toISOString();r.assignedBy=session.user.id
          append(r,command.operationId,'role',previous,r.template,command.reason)
        } else if(command.action==='resend') {
          if(r.status!=='pending') throw new Error('Only pending invitations can be resent.')
          append(r,command.operationId,'resend','pending','pending')
        } else throw new Error('Unknown action.')
        save(s)
        return r
      })
    },
  }
}
