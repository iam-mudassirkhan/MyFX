import type { Permission, PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { demoProfile } from '../demoProfile'
import type { createClientAdministration, ManagedClient } from './clientAdministration'
import { createSalesRoster, salesProfile, type SalesRepresentative, type SalesStatus } from './salesRoster'
import { browserMockStorage, type MockStoragePort } from '../mockStorage'

export type SalesQuery={search?:string;status?:SalesStatus|'';assignment?:'assigned'|'unassigned'|''
  sort?:'reference'|'name'|'status'|'clients'|'createdAt';direction?:'asc'|'desc';page?:number;size?:number}
export type SalesMetrics={assigned:number;shared:number;simulated:number;verified:number;pending:number;activeLive:number;unknownLive:number}
export function salesMetrics(rows:Pick<ManagedClient,'id'|'source'|'verification'|'activeLive'>[]):SalesMetrics {
  const unique=[...new Map(rows.map(r=>[r.id,r])).values()]
  return {assigned:unique.length,shared:unique.filter(r=>r.source==='shared').length,
    simulated:unique.filter(r=>r.source==='simulated').length,verified:unique.filter(r=>r.verification==='approved').length,
    pending:unique.filter(r=>['pending_review','additional_information','in_progress'].includes(r.verification)).length,
    activeLive:unique.filter(r=>r.activeLive===true).length,unknownLive:unique.filter(r=>r.activeLive===null).length}
}
export function createSalesTeam(session:PortalSession,clients:ReturnType<typeof createClientAdministration>,
  storage:()=>MockStoragePort|null=browserMockStorage) {
  const roster=createSalesRoster(session,storage)
  function authorize(p:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,p) || session.user.id!==demoProfile('SUPER_ADMIN').id) throw new Error('Sales management access required.')
  }
  async function allClients(signal:AbortSignal) {
    authorize('sales-team:view',signal)
    const rows:ManagedClient[]=[]
    let page=1,pages:number
    do {const result=await clients.list({page,size:50},signal);rows.push(...result.items);pages=result.pages;page++} while(page<=pages)
    return [...new Map(rows.map(r=>[r.id,r])).values()]
  }
  async function find(id:string,signal:AbortSignal) {
    const r=(await roster.list(signal)).find(x=>x.id===id)
    if(!r) throw new Error('Representative unavailable.')
    return r
  }
  function pageOf<T>(rows:T[],page?:number,size?:number) {
    const limit=[10,25,50].includes(size ?? 10)?size ?? 10:10
    const pages=Math.max(1,Math.ceil(rows.length/limit)), current=Math.min(pages,Math.max(1,Math.floor(page || 1)))
    return {items:rows.slice((current-1)*limit,current*limit),total:rows.length,page:current,pages}
  }
  return {
    async list(q:SalesQuery,signal:AbortSignal) {
      authorize('sales-team:view',signal)
      const [reps,all]=await Promise.all([roster.list(signal),allClients(signal)])
      const assigned=all.filter(c=>c.representative!==null)
      const rows=reps.map(r=>({...salesProfile(r),clients:assigned.filter(c=>c.representative===r.id).length}))
      const term=(q.search ?? '').trim().toLowerCase()
      const filtered=rows.filter(r=>(!term || [r.name,r.reference,r.email].some(v=>v.toLowerCase().includes(term))) &&
        (!q.status || r.status===q.status) && (!q.assignment || (q.assignment==='assigned'?r.clients>0:r.clients===0)))
      const sort=q.sort ?? 'reference',dir=q.direction==='desc'?-1:1
      filtered.sort((a,b)=>{
        if(sort==='createdAt' && a.createdAt===null && b.createdAt!==null) return 1
        if(sort==='createdAt' && b.createdAt===null && a.createdAt!==null) return -1
        const x=a[sort] ?? '',y=b[sort] ?? ''
        return dir*(typeof x==='number' && typeof y==='number'?x-y:String(x).localeCompare(String(y))) || a.reference.localeCompare(b.reference)
      })
      return {...pageOf(filtered,q.page,q.size),summary:{total:reps.length,active:reps.filter(r=>r.status==='active').length,
        assigned:assigned.length,unassigned:all.length-assigned.length,shared:all.filter(c=>c.source==='shared').length,
        simulated:all.filter(c=>c.source==='simulated').length}}
    },
    async detail(id:string,signal:AbortSignal) {
      authorize('sales-team:view',signal)
      const r=(await roster.list(signal)).find(x=>x.id===id)
      if(!r) return null
      const rows=(await allClients(signal)).filter(c=>c.representative===id)
      return {representative:salesProfile(r),metrics:salesMetrics(rows)}
    },
    async assigned(id:string,query:{search?:string;page?:number;size?:number},signal:AbortSignal) {
      authorize('sales-team:view',signal);await find(id,signal)
      const term=(query.search ?? '').trim().toLowerCase()
      const rows=(await allClients(signal)).filter(c=>c.representative===id &&
        (!term || [c.name,c.reference,c.email].some(v=>v.toLowerCase().includes(term))))
      return pageOf(rows,query.page,query.size)
    },
    async candidates(search:string,signal:AbortSignal) {
      authorize('sales-team:assign',signal);authorize('clients:assign',signal)
      const term=search.trim().toLowerCase()
      return (await allClients(signal)).filter(c=>!term || [c.name,c.reference,c.email].some(v=>v.toLowerCase().includes(term)))
    },
    async assign(input:{representativeId:string;clientId:string;remove:boolean;expectedVersion:number;expectedRepresentative:string|null;operationId:string},signal:AbortSignal) {
      authorize('sales-team:assign',signal);authorize('clients:assign',signal)
      const r=await find(input.representativeId,signal)
      if(!input.remove && r.status!=='active') throw new Error('Representative is ineligible for new assignments.')
      const state=await clients.state(input.clientId,signal)
      if(state.version!==input.expectedVersion || state.representative!==input.expectedRepresentative)
        throw new Error('Client changed in another session. Refresh and review.')
      if(input.remove && state.representative!==r.id) throw new Error('This client is not assigned to this representative.')
      return clients.commit(input.clientId,{action:'assign',representative:input.remove?null:r.id,
        operationId:input.operationId,expectedVersion:input.expectedVersion},signal)
    },
    async history(id:string,signal:AbortSignal) {
      authorize('sales-team:history:view',signal);authorize('clients:history:view',signal)
      const r=await find(id,signal)
      const events:({id:string;actor:string;at:string;action:string;previous:string|null;next:string|null;reason?:string;clientReference?:string;clientId?:string})[]=[...r.history]
      for(const c of await allClients(signal)) {
        for(const e of await clients.history(c.id,signal)) {
          if(e.action==='assign' && (e.previous===id || e.next===id))
            events.push({id:e.id,actor:e.actor,at:e.at,action:'assignment',previous:e.previous,next:e.next,clientReference:c.reference,clientId:c.id})
        }
      }
      return events.sort((a,b)=>b.at.localeCompare(a.at) || a.id.localeCompare(b.id))
    },
    async invite(input:Parameters<typeof roster.invite>[0],signal:AbortSignal) {return salesProfile(await roster.invite(input,signal))},
    async commit(id:string,command:Parameters<typeof roster.commit>[1],signal:AbortSignal) {return salesProfile(await roster.commit(id,command,signal))},
  }
}
export type SalesTeamService=ReturnType<typeof createSalesTeam>
export const salesName=(r:SalesRepresentative)=>r.name+' · '+r.reference
