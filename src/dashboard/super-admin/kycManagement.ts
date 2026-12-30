import type { Permission, PortalServices, PortalSession } from '../domain'
import type { DocumentCategory, VerificationRequest, VerificationStatus, VerificationStep } from '../kycDomain'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import type { createClientDirectory } from './clientDirectory'
import type { ApprovalCenter, ReviewStatus } from './approvalCenter'

export type KycDocument = { category:DocumentCategory; side:'front'|'back'|'single'; sampleId:'sample-a'|'sample-b'; step:'identity'|'address' }
export type KycRow = { id:string; clientId:string; clientReference:string; clientName:string; status:VerificationStatus
  submittedAt:string; updatedAt:string; documents:KycDocument[]; history:{status:VerificationStatus;at:string}[]
  reviewStatus:ReviewStatus|null; review:{id:string;version:number;revision:string}|null }
export type KycQuery = { search?:string; status?:VerificationStatus|''; category?:DocumentCategory|''
  outcome?:ReviewStatus|''; from?:string; to?:string; sort?:'submitted'|'updated'|'client'|'reference'
  direction?:'asc'|'desc'; page?:number; size?:number }
export type KycReview = { requestId:string; operationId:string; expectedVersion:number; sourceRevision:string
  outcome:'approved_for_followup'|'rejected'|'information_requested'; reason:string; affectedStep?:VerificationStep }
const statuses:readonly VerificationStatus[]=['not_started','in_progress','pending_review','additional_information','approved','rejected','restricted']

export function createKycManagement(session:PortalSession,services:PortalServices,
  directory:ReturnType<typeof createClientDirectory>,approvals:ApprovalCenter) {
  function auth(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,'kyc:view') || !hasPermission(session,permission) || session.user.id!==demoProfile('SUPER_ADMIN').id)
      throw new Error('KYC management access required.')
  }
  async function rows(signal:AbortSignal):Promise<KycRow[]> {
    auth('kyc:view',signal)
    const owners=[]
    let page=1,pages:number
    do {
      const result=await directory.list({page,size:50},signal)
      owners.push(...result.items.filter(c=>c.source==='shared'))
      pages=result.pages;page++
    } while(page<=pages)
    const [requirements,projections]=await Promise.all([services.verification.requirements(signal),
      hasPermission(session,'approvals:view') ? approvals.kycProjections(signal) : Promise.resolve([])])
    const result:KycRow[]=[]
    function document(s:VerificationRequest['draft']['identitySamples'][number],step:'identity'|'address'):KycDocument[] {
      const allowed=step==='identity'?requirements.identityTypes:requirements.addressTypes
      return s && ['sample-a','sample-b'].includes(s.sampleId) && ['front','back','single'].includes(s.side) &&
        allowed.some(t=>t.id===s.category) ? [{category:s.category,side:s.side,sampleId:s.sampleId,step}] : []
    }
    for(const owner of owners) {
      const record=await services.verification.current(owner.id,signal)
      if(record.ownerId!==owner.id) continue
      for(const request of record.requests) {
        if(request.ownerId!==owner.id || !/^kyc-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(request.id) ||
          !statuses.includes(request.status) || !Number.isFinite(Date.parse(request.submittedAt))) continue
        const approval=projections.find(p=>p.sourceReference===request.id && p.clientId===owner.id && p.sourceStatus===request.status)
        const docs=request.draft.identitySamples.flatMap(s=>document(s,'identity'))
        if(request.draft.addressSample) docs.push(...document(request.draft.addressSample,'address'))
        const history=request.history.filter(h=>statuses.includes(h.status) && Number.isFinite(Date.parse(h.at)))
          .map(({status,at})=>({status,at}))
        result.push({id:request.id,clientId:owner.id,clientReference:owner.reference,clientName:owner.name,
          status:request.status,submittedAt:request.submittedAt,updatedAt:history.at(-1)?.at ?? request.submittedAt,
          documents:docs,history,reviewStatus:approval?.reviewStatus ?? null,
          review:approval?{id:approval.id,version:approval.version,revision:approval.revision}:null})
      }
    }
    const counts=new Map<string,number>()
    result.forEach(r=>counts.set(r.id,(counts.get(r.id)??0)+1))
    signal.throwIfAborted()
    return result.filter(r=>counts.get(r.id)===1)
  }
  async function find(id:string,signal:AbortSignal) {return (await rows(signal)).find(r=>r.id===id) ?? null}
  function filtered(all:KycRow[],q:KycQuery) {
    const term=q.search?.trim().toLowerCase()??''
    return all.filter(r=>(!term || [r.id,r.clientReference,r.clientName].some(v=>v.toLowerCase().includes(term))) &&
      (!q.status || r.status===q.status) && (!q.category || r.documents.some(d=>d.category===q.category)) &&
      (!q.outcome || r.reviewStatus===q.outcome) && (!q.from || r.submittedAt.slice(0,10)>=q.from) &&
      (!q.to || r.submittedAt.slice(0,10)<=q.to))
  }
  function summary(all:KycRow[]) {
    return {total:all.length,pending:all.filter(r=>r.status==='pending_review').length,
      approved:all.filter(r=>r.status==='approved').length,information:all.filter(r=>r.status==='additional_information').length}
  }
  return {
    async listVerificationRequests(q:KycQuery,signal:AbortSignal) {
      const all=await rows(signal),list=filtered(all,q),sort=q.sort??'submitted',dir=q.direction==='asc'?1:-1
      const value=(r:KycRow)=>sort==='client'?r.clientName:sort==='reference'?r.id:sort==='updated'?r.updatedAt:r.submittedAt
      list.sort((a,b)=>dir*value(a).localeCompare(value(b)) || a.id.localeCompare(b.id))
      const size=[10,25,50].includes(q.size??10)?q.size??10:10,pages=Math.max(1,Math.ceil(list.length/size))
      const page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
      return {items:list.slice((page-1)*size,page*size),total:list.length,page,pages,summary:summary(all)}
    },
    async getVerificationSummary(q:KycQuery,signal:AbortSignal) {return summary(filtered(await rows(signal),q))},
    getVerificationRequest:find,
    async getSafeDocumentSummary(id:string,signal:AbortSignal) {return (await find(id,signal))?.documents ?? null},
    async getReviewState(id:string,signal:AbortSignal) {return (await find(id,signal))?.review ?? null},
    async getVerificationHistory(id:string,signal:AbortSignal) {
      auth('kyc:history:view',signal)
      const row=await find(id,signal)
      if(!row) throw new Error('Verification request unavailable.')
      const events=row.review && hasPermission(session,'approvals:history:view') ? await approvals.history(signal,row.review.id) : []
      return {source:row.history,decisions:events}
    },
    async submitSimulatedReview(input:KycReview,signal:AbortSignal) {
      auth('kyc:review',signal)
      if(!hasPermission(session,'approvals:review')) throw new Error('Approval review access required.')
      const row=await find(input.requestId,signal)
      if(!row || row.clientId===session.user.id || row.status!=='pending_review' || !row.review)
        throw new Error('Verification request unavailable for review.')
      return approvals.decide({operationId:input.operationId,requestId:row.review.id,expectedVersion:input.expectedVersion,
        sourceRevision:input.sourceRevision,outcome:input.outcome,reason:input.reason,affectedStep:input.affectedStep},signal)
    },
  }
}
export function kycRequestPath(id:string) {return '/super-admin/kyc/'+encodeURIComponent(id)}
