import type { Money, Permission, PortalServices, PortalSession } from '../domain'
import type { FundAvailability, FundReservation, WithdrawalAmounts, WithdrawalMethodId, WithdrawalStatus } from '../withdrawalDomain'
import { reservationFor } from '../withdrawalConfig'
import { safeAdd } from '../depositConfig'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import type { createClientDirectory } from './clientDirectory'
import type { ApprovalCenter, ApprovalItem } from './approvalCenter'

export type WithdrawalRow = {
  id:string;clientId:string;clientReference:string;clientName:string;accountId:string;accountReference:string
  methodId:WithdrawalMethodId;methodLabel:string;status:WithdrawalStatus;createdAt:string;amounts:WithdrawalAmounts
  reservation:FundReservation;review:Pick<ApprovalItem,'id'|'reviewStatus'|'version'|'revision'>|null
}
export type WithdrawalQuery = {
  search?:string;status?:WithdrawalStatus|'';reservation?:FundReservation['state']|'';method?:WithdrawalMethodId|''
  outcome?:ApprovalItem['reviewStatus']|'';from?:string;to?:string
  sort?:'created'|'reference'|'client'|'amount'|'status';direction?:'asc'|'desc';page?:number;size?:number
}
export type WithdrawalReview = {
  withdrawalId:string;operationId:string;expectedVersion:number;sourceRevision:string
  outcome:'approved_for_followup'|'rejected';reason:string
}
const reference=/^wd-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const statuses:readonly WithdrawalStatus[]=['pending_review','information_required','approved','processing','reconciliation_required','completed','rejected','failed','cancelled']
const validMoney=(m:Money|null)=>m===null || !!m && m.currency==='USD' && Number.isSafeInteger(m.minor) && m.minor>=0
function copyMoney(m:Money|null):Money|null {return m?{minor:m.minor,currency:m.currency}:null}
function amountsOf(a:WithdrawalAmounts):WithdrawalAmounts|null {
  if(!a?.requested || !a.debit || !a.payout || ![a.requested,a.providerFee,a.brokerageFee,a.debit,a.payout].every(validMoney) ||
    a.requested.minor<=0 || [a.providerFee,a.brokerageFee,a.debit,a.payout].some(m=>m && m.currency!==a.requested.currency)) return null
  return {requested:copyMoney(a.requested)!,providerFee:copyMoney(a.providerFee),brokerageFee:copyMoney(a.brokerageFee),
    debit:copyMoney(a.debit),payout:copyMoney(a.payout)}
}
export function withdrawalPath(id:string) {return '/super-admin/withdrawals/'+encodeURIComponent(id)}

export function createWithdrawalManagement(session:PortalSession,services:PortalServices,
  directory:ReturnType<typeof createClientDirectory>,approvals:ApprovalCenter) {
  function auth(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,'withdrawals:view') || !hasPermission(session,permission) || session.user.id!==demoProfile('SUPER_ADMIN').id)
      throw new Error('Withdrawal management access required.')
  }
  async function all(signal:AbortSignal) {
    auth('withdrawals:view',signal)
    const owners=[]
    let page=1,pages:number
    do {
      const result=await directory.list({page,size:50},signal)
      owners.push(...result.items.filter(c=>c.source==='shared'));pages=result.pages;page++
    } while(page<=pages)
    const [options,projections]=await Promise.all([services.withdrawals.options(signal),
      hasPermission(session,'approvals:view')?approvals.withdrawalProjections(signal):Promise.resolve([])])
    const groups=await Promise.all(owners.map(async owner=>{
      const [accounts,eligibility]=await Promise.all([services.accounts.list(owner.id,signal),services.withdrawals.accounts(owner.id,signal)])
      return (await Promise.all(accounts.items.map(async account=>{
        const eligible=eligibility.find(e=>e.account.id===account.id)
        if(!eligible) return []
        const requests=await services.withdrawals.forAccount(owner.id,account.id,signal)
        return requests.flatMap(w=>{
          const amounts=amountsOf(w.amounts),method=options.methods.find(m=>m.id===w.methodId)
          if(w.ownerId!==owner.id || w.accountId!==account.id || !reference.test(w.id) || !amounts || !method ||
            !statuses.includes(w.status) || !Number.isFinite(Date.parse(w.createdAt))) return []
          const hold=reservationFor(w),review=projections.find(p=>p.sourceReference===w.id && p.clientId===owner.id && p.sourceStatus===w.status)
          const destination=options.destinations.find(d=>d.id===w.destination.id && d.methodId===w.methodId && d.currency===amounts.requested.currency)
          const row:WithdrawalRow={id:w.id,clientId:owner.id,clientReference:owner.reference,clientName:owner.name,
            accountId:account.id,accountReference:account.reference,methodId:w.methodId,methodLabel:method.label,amounts,status:w.status,
            createdAt:w.createdAt,reservation:{transactionId:w.id,accountId:account.id,amount:amounts.debit!,state:hold.state},
            review:review?{id:review.id,reviewStatus:review.reviewStatus,version:review.version,revision:review.revision}:null}
          const funds:FundAvailability={reserved:eligible.funds.reserved,available:eligible.funds.available,
            freeMargin:eligible.funds.freeMargin,floatingProfit:eligible.funds.floatingProfit}
          return [{row,funds,method:{label:method.label,available:method.available,currencies:method.currencies,
            treatment:method.fees?.treatment??null,destination:destination?.label??null},
            timeline:w.history.filter(h=>statuses.includes(h.status) && Number.isFinite(Date.parse(h.at))).map(({status,at})=>({status,at}))}]
        })
      }))).flat()
    }))
    const rows=groups.flat(),counts=new Map<string,number>()
    rows.forEach(({row})=>counts.set(row.id,(counts.get(row.id)??0)+1))
    signal.throwIfAborted()
    return rows.filter(({row})=>counts.get(row.id)===1)
  }
  function filter(rows:WithdrawalRow[],q:WithdrawalQuery) {
    const term=q.search?.trim().toLowerCase()??''
    return rows.filter(r=>(!term || [r.id,r.clientReference,r.clientName,r.accountReference].some(v=>v.toLowerCase().includes(term))) &&
      (!q.status || r.status===q.status) && (!q.reservation || r.reservation.state===q.reservation) &&
      (!q.method || r.methodId===q.method) && (!q.outcome || r.review?.reviewStatus===q.outcome) &&
      (!q.from || r.createdAt.slice(0,10)>=q.from) && (!q.to || r.createdAt.slice(0,10)<=q.to))
  }
  function summary(rows:WithdrawalRow[],allRows:WithdrawalRow[]) {
    const held=new Map<Money['currency'],number>()
    for(const r of allRows.filter(r=>r.reservation.state==='held')) {
      const m=r.reservation.amount
      held.set(m.currency,safeAdd(held.get(m.currency)??0,m.minor))
    }
    return {total:rows.length,pending:rows.filter(r=>r.status==='pending_review').length,
      completed:rows.filter(r=>r.status==='completed').length,held:[...held].map(([currency,minor])=>({currency,minor}))}
  }
  async function find(id:string,signal:AbortSignal) {
    auth('withdrawals:view',signal)
    if(!reference.test(id)) return null
    return (await all(signal)).find(x=>x.row.id===id)??null
  }
  return {
    async listWithdrawals(q:WithdrawalQuery,signal:AbortSignal) {
      const allRows=(await all(signal)).map(x=>x.row),rows=filter(allRows,q),sort=q.sort??'created',dir=q.direction==='asc'?1:-1
      const value=(r:WithdrawalRow)=>sort==='reference'?r.id:sort==='client'?r.clientName:sort==='status'?r.status:r.createdAt
      rows.sort((a,b)=>dir*(sort==='amount'?a.amounts.requested.minor-b.amounts.requested.minor:value(a).localeCompare(value(b))) || a.id.localeCompare(b.id))
      const size=[10,25,50].includes(q.size??10)?q.size??10:10,pages=Math.max(1,Math.ceil(rows.length/size))
      const page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
      return {items:rows.slice((page-1)*size,page*size),total:rows.length,page,pages,summary:summary(rows,allRows)}
    },
    async getWithdrawal(id:string,signal:AbortSignal) {return (await find(id,signal))?.row??null},
    async getReservation(id:string,signal:AbortSignal) {
      const x=await find(id,signal)
      return x?{reservation:x.row.reservation,funds:x.funds}:null
    },
    async getMethod(id:string,signal:AbortSignal) {return (await find(id,signal))?.method??null},
    async getTimeline(id:string,signal:AbortSignal) {
      auth('withdrawals:history:view',signal)
      const x=await find(id,signal)
      if(!x) throw new Error('Withdrawal unavailable.')
      return x.timeline
    },
    async getReviewHistory(id:string,signal:AbortSignal) {
      auth('withdrawals:history:view',signal)
      const x=await find(id,signal)
      if(!x) throw new Error('Withdrawal unavailable.')
      return x.row.review && hasPermission(session,'approvals:history:view')?approvals.history(signal,x.row.review.id):[]
    },
    async submitReview(input:WithdrawalReview,signal:AbortSignal) {
      auth('withdrawals:review',signal)
      if(!hasPermission(session,'approvals:review')) throw new Error('Approval review access required.')
      const x=await find(input.withdrawalId,signal)
      if(!x || x.row.status!=='pending_review' || !x.row.review || x.row.clientId===session.user.id ||
        !['approved_for_followup','rejected'].includes(input.outcome)) throw new Error('Withdrawal unavailable for review.')
      return approvals.decide({operationId:input.operationId,requestId:x.row.review.id,expectedVersion:input.expectedVersion,
        sourceRevision:input.sourceRevision,outcome:input.outcome,reason:input.reason},signal)
    },
  }
}
