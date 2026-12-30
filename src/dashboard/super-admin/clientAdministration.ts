import type { Permission, PortalSession } from '../domain'
import { previewPolicy } from './policy'
import { hasPermission } from '../permissions'
import { browserMockStorage, withMockLock, type MockStoragePort } from '../mockStorage'
import { demoProfile } from '../demoProfile'
import { readSalesRoster, salesStoreKey, salesInfo } from './salesRoster'
import { countActiveClients, type DirectoryQuery, type DirectoryClient, type createClientDirectory } from './clientDirectory'

export const adminPrefix = 'foxnance.demo-client-administration.v1.'
export const adminEvent = 'foxnance:client-administration-changed'
export const adminStatuses = ['active','restricted','suspended'] as const
export type AdminStatus = typeof adminStatuses[number]
export type AdminAction = 'status' | 'note' | 'assign' | 'export'
export type AdminEvent = {
  id:string; action:AdminAction; actor:string; at:string; clientId:string; previous:string | null; next:string | null; reason?:string
}
export type AdminNote = {id:string; author:string; at:string; text:string}
export type AdminRecord = {
  schema:1; clientId:string; version:number; status:AdminStatus; representative:string | null
  assignedAt:string | null; assignedBy:string | null; notes:AdminNote[]; history:AdminEvent[]
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const validStatus = (s:unknown): s is AdminStatus => adminStatuses.some(v=>v===s)
export function canTransition(from:AdminStatus,to:AdminStatus) {
  return from !== to && validStatus(to) && (from !== 'suspended' || to === 'active')
}
const validText = (s:unknown,min:number,max:number): s is string =>
  typeof s==='string' && s.trim().length>=min && s.trim().length<=max &&
  !Array.from(s).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))
const validDate = (s:unknown) => typeof s==='string' && Number.isFinite(Date.parse(s))

const blank = (clientId:string):AdminRecord => ({schema:1,clientId,version:0,status:'active',representative:null,
  assignedAt:null,assignedBy:null,notes:[],history:[]})
export function csvCell(value:string | number | null) {
  let s = String(value ?? '')
  const first=Array.from(s).find(c=>c.trim()!=='' && c.charCodeAt(0)>32) ?? ''
  if (['=','+','@','-'].includes(first) || /^[\t\r\n]/.test(s) ||
    Array.from(s).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))) s = "'" + s
  return '"' + s.replaceAll('"','""') + '"'
}
export type AdminCommand = {operationId:string; expectedVersion:number} & (
  | {action:'status'; status:AdminStatus; reason:string}
  | {action:'note'; text:string}
  | {action:'assign'; representative:string | null}
)
function validExportEntry(value:unknown) {
  if (!value || typeof value!=='object') return false
  const e=value as Record<string,unknown>
  return typeof e.operationId==='string' && uuid.test(e.operationId) && validDate(e.at) &&
    typeof e.actor==='string' && typeof e.count==='number' && Number.isSafeInteger(e.count) && e.count>=0
}
function summarize(rows:ManagedClient[]) {
  return {total:rows.length,verified:rows.filter(r=>r.verification==='approved').length,
    pending:rows.filter(r=>['pending_review','additional_information','in_progress'].includes(r.verification)).length,
    activeLive:countActiveClients(rows)}
}
export function createClientAdministration(session:PortalSession, directory:ReturnType<typeof createClientDirectory>,
  storage:()=>MockStoragePort | null = browserMockStorage,
  notify = () => { if (typeof window!=='undefined') window.dispatchEvent(new Event(adminEvent)) }) {
  function authorize(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if (!hasPermission(session,permission) || session.user.id!==demoProfile('SUPER_ADMIN').id) throw new Error('Administrative access required.')
  }
  async function resolve(id:string,signal:AbortSignal) {
    const client = await directory.get(id,signal)
    if (!client) throw new Error('Client unavailable.')
    return client
  }
  function read(id:string):AdminRecord {
    const port = storage()
    if (!port) throw new Error('Administrative storage unavailable.')
    const raw = port.getItem(adminPrefix+id)
    if (!raw) return blank(id)
    let r:AdminRecord
    try { r=JSON.parse(raw) as AdminRecord } catch { throw new Error('Administrative record is invalid.') }
    if (!r || r.schema!==1 || r.clientId!==id || !Number.isSafeInteger(r.version) || r.version<0 ||
      !validStatus(r.status) || !(r.representative===null || typeof r.representative==='string' && readSalesRoster(storage).records.some(x=>x.id===r.representative)) ||
      !(r.assignedAt===null || validDate(r.assignedAt)) || !(r.assignedBy===null || typeof r.assignedBy==='string') ||
      !Array.isArray(r.notes) || !Array.isArray(r.history) ||
      r.notes.some(n=>!n || !uuid.test(n.id) || !validText(n.text,3,2000) || !validDate(n.at) || !validText(n.author,1,120)) ||
      r.history.some(e=>!e || !uuid.test(e.id) || e.clientId!==id || !['status','note','assign','export'].includes(e.action) ||
        !validDate(e.at) || !validText(e.actor,1,120) || !(e.previous===null || typeof e.previous==='string') ||
        !(e.next===null || typeof e.next==='string') || !(e.reason===undefined || validText(e.reason,3,500))) ||
      new Set(r.history.map(e=>e.id)).size!==r.history.length || r.version!==r.history.length)
      throw new Error('Administrative record is invalid.')
    return r
  }
  async function commit(id:string, command:AdminCommand, signal:AbortSignal) {
    const permission:Permission = command.action==='status'?'clients:manage-status':
      command.action==='note'?'clients:notes:create':'clients:assign'
    authorize(permission,signal)
    await resolve(id,signal)
    if (!uuid.test(command.operationId) || !Number.isSafeInteger(command.expectedVersion)) throw new Error('Invalid operation.')
    const save=()=>withMockLock(adminPrefix+id,()=>{
      signal.throwIfAborted()
      const r=read(id)
      if (r.history.some(e=>e.id===command.operationId)) throw new Error('This operation was already submitted.')
      if (r.version!==command.expectedVersion) throw new Error('Client changed in another session. Refresh and review.')
      const at=new Date().toISOString(), actor=session.user.id
      let previous:string|null=null, next:string|null=null, reason:string|undefined
      if (command.action==='status') {
        if (!canTransition(r.status,command.status)) throw new Error('Invalid status transition.')
        if (!validText(command.reason,3,500)) throw new Error('Enter a reason of 3 to 500 characters.')
        previous=r.status; next=command.status; reason=command.reason.trim(); r.status=command.status
      } else if (command.action==='note') {
        if (!validText(command.text,3,2000)) throw new Error('Enter a note of 3 to 2000 characters.')
        r.notes.unshift({id:command.operationId,author:actor,at,text:command.text.trim()})
      } else if (command.action==='assign') {
        if (command.representative!==null && !readSalesRoster(storage).records.some(x=>x.id===command.representative && x.status==='active'))
          throw new Error('Representative is unavailable or ineligible.')
        if (r.representative===command.representative) throw new Error('Assignment is unchanged.')
        previous=r.representative; next=command.representative; r.representative=next
        r.assignedAt=next?at:null; r.assignedBy=next?actor:null
      } else throw new Error('Unknown action.')
      r.history.unshift({id:command.operationId,action:command.action,actor,at,clientId:id,previous,next,...(reason?{reason}:{})})
      r.version++
      const port=storage()
      if (!port) throw new Error('Administrative storage unavailable.')
      try { port.setItem(adminPrefix+id,JSON.stringify(r)) } catch { throw new Error('Administrative changes could not be saved.') }
      notify()
      return {version:r.version,operationId:command.operationId}
    })
    return command.action==='assign'?withMockLock(salesStoreKey,save):save()
  }
  async function matching(query:AdminDirectoryQuery,signal:AbortSignal) {
    authorize('clients:view',signal)
    if (query.representative!==undefined) authorize('clients:assign',signal)
    const rows: ManagedClient[]=[]
    let page=1, pages:number
    do {
      const result=await directory.list({...query,page,size:50},signal)
      pages=result.pages; page++
      for (const client of result.items) {
        const r=read(client.id)
        if ((!query.adminStatus || r.status===query.adminStatus) &&
          (query.representative===undefined || (query.representative==='unassigned'?r.representative===null:r.representative===query.representative)))
          rows.push({...client,adminStatus:r.status,representative:r.representative,version:r.version})
      }
    } while (page<=pages)
    return rows
  }
  return {
    async list(query:AdminDirectoryQuery,signal:AbortSignal) {
      const rows=await matching(query,signal), size=[10,25,50].includes(query.size ?? 10)?query.size ?? 10:10
      const pages=Math.max(1,Math.ceil(rows.length/size)), page=Math.min(pages,Math.max(1,Math.floor(query.page || 1)))
      return {items:rows.slice((page-1)*size,page*size),total:rows.length,page,pages,summary:summarize(rows)}
    },
    async summary(query:AdminDirectoryQuery,signal:AbortSignal) {
      const rows=await matching(query,signal)
      return summarize(rows)
    },
    async state(id:string,signal:AbortSignal) {
      authorize('clients:view',signal); await resolve(id,signal)
      const r=read(id)
      return {version:r.version,status:r.status,representative:r.representative,assignedAt:r.assignedAt,assignedBy:r.assignedBy,
        representativeInfo:(()=>{const rep=readSalesRoster(storage).records.find(x=>x.id===r.representative);return rep?salesInfo(rep):null})()}
    },
    async notes(id:string,signal:AbortSignal) {
      authorize('clients:notes:view',signal); await resolve(id,signal); return read(id).notes
    },
    async history(id:string,signal:AbortSignal) {
      authorize('clients:history:view',signal); await resolve(id,signal); return read(id).history
    },
    async representatives(query:string,signal:AbortSignal,eligibleOnly=false) {
      authorize('clients:assign',signal)
      return readSalesRoster(storage).records.filter(r=>(!eligibleOnly || r.status==='active') &&
        (r.name+' '+r.reference+' '+r.email).toLowerCase().includes(query.trim().toLowerCase())).map(salesInfo)
    },
    async commit(id:string,command:AdminCommand,signal:AbortSignal) { return commit(id,command,signal) },
    async export(query:AdminDirectoryQuery,signal:AbortSignal,operationId=crypto.randomUUID(),scope:'directory'|'leads'='directory') {
      authorize('clients:export',signal)
      if (scope!=='directory') {
        if (previewPolicy.rules.some(r=>r.label==='Lead Export (Client Data)' && r.required))
          throw new Error('Lead export requires approval. Approval workflow is unavailable.')
        throw new Error('Export scope unavailable.')
      }
      if (!uuid.test(operationId)) throw new Error('Invalid export reference.')
      // Directory metadata excludes lead records covered by the illustrative lead export rule.
      const rows=await matching(query,signal)
      const fields=['Client reference','Country','Verification','Administrative status','Registered','Live accounts','Demo accounts','Representative reference','Source']
      const lines=[fields.map(csvCell).join(',')]
      for (const c of rows) {
        const r=read(c.id)
        lines.push([c.reference,c.country,c.verification,r.status,c.registered,c.live,c.demo,
          readSalesRoster(storage).records.find(x=>x.id===r.representative)?.reference ?? null,c.source].map(csvCell).join(','))
      }
      // Log only the count and actor. No search terms or payload are persisted.
      const at=new Date().toISOString(), key=adminPrefix+'exports'
      await withMockLock(key,()=>{
        const port=storage()
        if (!port) throw new Error('Administrative storage unavailable.')
        const raw=port.getItem(key)
        let log:unknown[]=[]
        if (raw) {try {log=JSON.parse(raw)} catch {throw new Error('Export history is invalid.')}
          if (!Array.isArray(log) || log.some(e=>!validExportEntry(e))) throw new Error('Export history is invalid.')}
        if (log.some(e=>(e as {operationId:string}).operationId===operationId)) throw new Error('Export already recorded.')
        try {port.setItem(key,JSON.stringify([...log,{operationId,actor:session.user.id,at,count:rows.length}]))}
        catch {throw new Error('Export could not be recorded.')}
        notify()
      })
      return {csv:'\uFEFF'+lines.join('\r\n'),count:rows.length,fields,filename:'foxnance-demo-clients-'+at.slice(0,10)+'.csv'}
    },
  }
}
export type AdminDirectoryQuery = DirectoryQuery & {adminStatus?:AdminStatus | ''; representative?:string}
export type ManagedClient = DirectoryClient & {adminStatus:AdminStatus; representative:string | null; version:number}
export const adminActorLabel = (id:string) => id===demoProfile('SUPER_ADMIN').id ? 'Demo Super Admin' : id
