import type { Money, Permission, PortalServices, PortalSession, TradingAccount } from '../domain'
import type { DepositAmounts, PaymentMethod, PaymentMethodId, TransactionStatus } from '../financialDomain'
import { safeAdd } from '../depositConfig'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import type { createClientDirectory } from './clientDirectory'
import type { ApprovalItem, ApprovalCenter } from './approvalCenter'

export type DepositRow = { id:string; clientId:string; clientReference:string; clientName:string
  accountId:string; accountReference:string; environment:TradingAccount['kind']; methodId:PaymentMethodId
  methodLabel:string; amounts:DepositAmounts; status:TransactionStatus; createdAt:string
  review:Pick<ApprovalItem,'id'|'reviewStatus'|'version'|'revision'>|null }
export type DepositQuery = { search?:string; status?:TransactionStatus|''; method?:PaymentMethodId|''
  client?:string; from?:string; to?:string; outcome?:ApprovalItem['reviewStatus']|''
  sort?:'created'|'reference'|'client'|'amount'|'status'; direction?:'asc'|'desc'; page?:number; size?:number }
export type DepositReview = { depositId:string; operationId:string; expectedVersion:number; sourceRevision:string
  outcome:'approved_for_followup'|'rejected'; reason:string }
const reference=/^dep-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const statuses:readonly TransactionStatus[]=['pending','processing','completed','failed','rejected','cancelled','expired']
const validMoney=(m:Money|null)=>m===null || !!m && m.currency==='USD' && Number.isSafeInteger(m.minor) && m.minor>=0
function safeAmounts(a:DepositAmounts):DepositAmounts|null {
  if(!a?.requested || !validMoney(a.requested) || a.requested.minor<=0 ||
    ![a.providerFee,a.brokerageFee,a.payable,a.credited].every(validMoney)) return null
  const copy=(m:Money|null)=>m?{minor:m.minor,currency:m.currency}:null
  return {requested:{minor:a.requested.minor,currency:a.requested.currency},providerFee:copy(a.providerFee),
    brokerageFee:copy(a.brokerageFee),payable:copy(a.payable),credited:copy(a.credited)}
}
function methodSummary(m:PaymentMethod,limits:{minimum:number;maximum:number}) {
  return {id:m.id,label:m.label,available:m.available,currencies:[...m.currencies],minimum:m.minimum??limits.minimum,
    maximum:m.maximum??limits.maximum,description:m.description}
}
export function depositPath(id:string) {return '/super-admin/deposits/'+encodeURIComponent(id)}

export function createDepositManagement(session:PortalSession,services:PortalServices,
  directory:ReturnType<typeof createClientDirectory>,approvals:ApprovalCenter) {
  function auth(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,'deposits:view') || !hasPermission(session,permission) || session.user.id!==demoProfile('SUPER_ADMIN').id)
      throw new Error('Deposit management access required.')
  }
  async function all(signal:AbortSignal) {
    auth('deposits:view',signal)
    const owners=[]
    let page=1,pages:number
    do {
      const result=await directory.list({page,size:50},signal)
      owners.push(...result.items.filter(c=>c.source==='shared'));pages=result.pages;page++
    } while(page<=pages)
    const [options,projections]=await Promise.all([services.deposits.options(signal),
      hasPermission(session,'approvals:view')?approvals.depositProjections(signal):Promise.resolve([])])
    const groups=await Promise.all(owners.map(async owner=>{
      const accounts=await services.accounts.list(owner.id,signal)
      const rows=await Promise.all(accounts.items.map(async account=>{
        const deposits=await services.deposits.forAccount(owner.id,account.id,signal)
        return deposits.flatMap(d=>{
          const amounts=safeAmounts(d.amounts),method=options.methods.find(m=>m.id===d.methodId)
          if(d.ownerId!==owner.id || d.accountId!==account.id || !reference.test(d.id) || !amounts || !method ||
            !statuses.includes(d.status) || !Number.isFinite(Date.parse(d.createdAt))) return []
          const approval=projections.find(p=>p.sourceReference===d.id && p.clientId===owner.id && p.sourceStatus===d.status)
          const row:DepositRow={id:d.id,clientId:owner.id,clientReference:owner.reference,clientName:owner.name,
            accountId:account.id,accountReference:account.reference,environment:account.kind,methodId:d.methodId,
            methodLabel:method.label,amounts,status:d.status,createdAt:d.createdAt,
            review:approval?{id:approval.id,reviewStatus:approval.reviewStatus,version:approval.version,revision:approval.revision}:null}
          const timeline=d.history.filter(h=>statuses.includes(h.status) && Number.isFinite(Date.parse(h.at)))
            .map(({status,at})=>({status,at}))
          return [{row,timeline,method:methodSummary(method,options)}]
        })
      }))
      return rows.flat()
    }))
    const rows=groups.flat(),counts=new Map<string,number>()
    rows.forEach(({row})=>counts.set(row.id,(counts.get(row.id)??0)+1))
    signal.throwIfAborted()
    return rows.filter(({row})=>counts.get(row.id)===1)
  }
  function filter(rows:DepositRow[],q:DepositQuery) {
    const term=q.search?.trim().toLowerCase()??''
    return rows.filter(r=>(!term || [r.id,r.clientReference,r.clientName,r.accountReference].some(v=>v.toLowerCase().includes(term))) &&
      (!q.status || r.status===q.status) && (!q.method || r.methodId===q.method) &&
      (!q.client || r.clientReference.toLowerCase()===q.client.toLowerCase()) &&
      (!q.from || r.createdAt.slice(0,10)>=q.from) && (!q.to || r.createdAt.slice(0,10)<=q.to) &&
      (!q.outcome || r.review?.reviewStatus===q.outcome))
  }
  function summary(rows:DepositRow[]) {
    const completed=rows.filter(r=>r.status==='completed'),totals=new Map<Money['currency'],number>()
    let unavailable=0
    for(const r of completed) {
      // Credit is a source amount, not a new ledger movement. Never infer it from requested funds.
      const m=r.amounts.credited
      if(!m) {unavailable++;continue}
      totals.set(m.currency,safeAdd(totals.get(m.currency)??0,m.minor))
    }
    return {total:rows.length,pending:rows.filter(r=>r.status==='pending'||r.status==='processing').length,
      completed:completed.length,completedAmounts:[...totals].map(([currency,minor])=>({currency,minor})),unavailable}
  }
  async function find(id:string,signal:AbortSignal) {
    auth('deposits:view',signal)
    if(!reference.test(id)) return null
    return (await all(signal)).find(x=>x.row.id===id)??null
  }
  return {
    async listDeposits(q:DepositQuery,signal:AbortSignal) {
      const rows=filter((await all(signal)).map(x=>x.row),q),sort=q.sort??'created',dir=q.direction==='asc'?1:-1
      const value=(r:DepositRow)=>sort==='reference'?r.id:sort==='client'?r.clientName:sort==='status'?r.status:r.createdAt
      rows.sort((a,b)=>dir*(sort==='amount'?a.amounts.requested.minor-b.amounts.requested.minor:value(a).localeCompare(value(b))) || a.id.localeCompare(b.id))
      const size=[10,25,50].includes(q.size??10)?q.size??10:10,pages=Math.max(1,Math.ceil(rows.length/size))
      const page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
      return {items:rows.slice((page-1)*size,page*size),total:rows.length,page,pages,summary:summary(rows)}
    },
    async getDepositSummary(q:DepositQuery,signal:AbortSignal) {return summary(filter((await all(signal)).map(x=>x.row),q))},
    async getDeposit(id:string,signal:AbortSignal) {
      const item=await find(id,signal)
      if(!item) return null
      const transaction=await services.history.detail(item.row.clientId,id,signal)
      const transactionReference=transaction && transaction.id===id && transaction.type==='deposit' &&
        transaction.accountId===item.row.accountId && !transaction.legacy?transaction.id:null
      return {...item.row,transactionReference}
    },
    async getPaymentMethod(id:string,signal:AbortSignal) {return (await find(id,signal))?.method??null},
    async getDepositTimeline(id:string,signal:AbortSignal) {
      auth('deposits:history:view',signal)
      const item=await find(id,signal)
      if(!item) throw new Error('Deposit unavailable.')
      return item.timeline
    },
    async getReviewHistory(id:string,signal:AbortSignal) {
      auth('deposits:history:view',signal)
      const item=await find(id,signal)
      if(!item) throw new Error('Deposit unavailable.')
      return item.row.review && hasPermission(session,'approvals:history:view')?approvals.history(signal,item.row.review.id):[]
    },
    async submitReview(input:DepositReview,signal:AbortSignal) {
      auth('deposits:review',signal)
      if(!hasPermission(session,'approvals:review')) throw new Error('Approval review access required.')
      const item=await find(input.depositId,signal)
      if(!item || item.row.status!=='pending' || !item.row.review || item.row.clientId===session.user.id ||
        !['approved_for_followup','rejected'].includes(input.outcome)) throw new Error('Deposit unavailable for review.')
      return approvals.decide({operationId:input.operationId,requestId:item.row.review.id,expectedVersion:input.expectedVersion,
        sourceRevision:input.sourceRevision,outcome:input.outcome,reason:input.reason},signal)
    },
  }
}
