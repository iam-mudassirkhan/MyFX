import type { Money, Permission, PortalServices, PortalSession, TradingAccount } from '../domain'
import type { HistoryEntry, HistoryStatus, HistoryType } from '../transactionDomain'
import type { FundReservation } from '../withdrawalDomain'
import { reservationFor } from '../withdrawalConfig'
import { transferReservation } from '../transferConfig'
import { safeAdd } from '../depositConfig'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import { boundaries, periodFor } from './analytics'
import type { createClientDirectory } from './clientDirectory'
import type { ApprovalCenter } from './approvalCenter'
import { csvRows } from '../reports/export'

export type FinancialPeriod={from:string;to:string}
export type FinancialQuery=FinancialPeriod & {
  search?:string;type?:HistoryType|'';status?:HistoryStatus|'';client?:string;account?:string
  sort?:'date'|'reference'|'amount'|'status';direction?:'asc'|'desc';page?:number;size?:number
}
export type OversightRow={
  id:string;clientId:string;clientReference:string;accountId:string;accountReference:string;destinationReference:string|null
  environment:TradingAccount['kind'];type:HistoryType;status:HistoryStatus;createdAt:string;completedAt:string|null
  requested:Money;fee:Money|null;debit:Money|null;credit:Money|null; payout:Money|null;legacy:boolean
  reservation:FundReservation|null;observations:string[]
}
type Evidence={id:string;transactionId:string;accountId:string;amount:Money;at:string}
const usd=(minor:number):Money=>({minor,currency:'USD'})
function valid(m:Money|null|undefined):m is Money {return !!m && m.currency==='USD' && Number.isSafeInteger(m.minor)}
function positive(m:Money|null|undefined):Money|null {
  if(m==null) return null
  if(!valid(m) || m.minor<0) throw new Error('Unsupported financial amount or currency.')
  return usd(m.minor)
}
function signedSum(a:number,b:number) {
  if(!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || !Number.isSafeInteger(a+b)) throw new Error('Financial total exceeds supported range.')
  return a+b
}
function expectedMovements(row:OversightRow, destinationId:string|null):Evidence[]|null {
  const {id,accountId,completedAt:at}=row
  if(!at || !row.debit && row.type!=='deposit') return null
  const entry=(prefix:string,accountId:string,minor:number):Evidence=>({id:prefix+'-'+id,transactionId:id,accountId,amount:usd(minor),at})
  if(row.type==='deposit') return row.credit?[entry('credit',accountId,row.credit.minor)]:null
  if(row.type==='withdrawal') return row.debit?[entry('debit',accountId,-row.debit.minor)]:null
  if(!destinationId || !row.credit || !row.debit || !row.fee) return null
  return [entry('debit',accountId,-row.debit.minor),entry('credit',destinationId,row.credit.minor),
    ...(row.fee.minor?[entry('fee','simulation-transfer-fees',row.fee.minor)]:[])]
}
export function checkMovements(row:OversightRow,destinationId:string|null,evidence:readonly Evidence[]) {
  if(row.legacy) return ['Historical sample has no verified ledger coverage.']
  if(row.status==='reconciliation_required') return ['Source requires reconciliation.']
  if(row.status!=='completed' && evidence.some(m=>m.transactionId===row.id)) return ['Movement exists before source completion.']
  if(row.status!=='completed') return []
  const expected=expectedMovements(row,destinationId)
  if(!expected) return ['Completion or movement coverage unavailable.']
  const actual=evidence.filter(m=>m.transactionId===row.id)
  if(actual.length!==expected.length || expected.some(e=>!actual.some(m=>m.id===e.id && m.accountId===e.accountId &&
    m.amount.currency===e.amount.currency && m.amount.minor===e.amount.minor)))
    return ['Recorded movements do not match the source request.']
  return []
}
export function summarizeFinancial(rows:readonly OversightRow[],period:FinancialPeriod) {
  const {start,end}=boundaries(period)
  let deposits=0,withdrawals=0,transfers=0,transferCount=0,held=0,uncovered=0,reconciliation=0
  const buckets=new Map<string,{date:string;deposits:number;withdrawals:number;net:number;transfers:number}>()
  for(const r of rows) {
    if(r.environment!=='live') continue
    for(const m of [r.requested,r.credit,r.debit,r.payout,r.fee,r.reservation?.amount]) positive(m)
    if(r.reservation?.state==='held' && r.type==='withdrawal') held=safeAdd(held,r.reservation.amount.minor)
    if(r.status==='reconciliation_required') reconciliation++
    if(r.status!=='completed') continue
    if(!r.completedAt || r.legacy) {uncovered++;continue}
    const at=Date.parse(r.completedAt)
    if(at<start || at>=end) continue
    if(r.type==='deposit' && !r.credit || r.type==='withdrawal' && !r.payout) {uncovered++;continue}
    const date=new Date(r.completedAt).toISOString().slice(0,10),b=buckets.get(date)??{date,deposits:0,withdrawals:0,net:0,transfers:0}
    if(r.type==='deposit') {deposits=safeAdd(deposits,r.credit!.minor);b.deposits=safeAdd(b.deposits,r.credit!.minor)}
    if(r.type==='withdrawal') {withdrawals=safeAdd(withdrawals,r.payout!.minor);b.withdrawals=safeAdd(b.withdrawals,r.payout!.minor)}
    if(r.type==='transfer') {transfers=safeAdd(transfers,r.requested.minor);b.transfers=safeAdd(b.transfers,r.requested.minor);transferCount++}
    b.net=signedSum(b.deposits,-b.withdrawals)
    buckets.set(date,b)
  }
  const trends=buckets.size?Array.from({length:(end-start)/86400000},(_,i)=>{
    const date=new Date(start+i*86400000).toISOString().slice(0,10)
    return buckets.get(date)??{date,deposits:0,withdrawals:0,net:0,transfers:0}
  }):[]
  return {deposits:usd(deposits),withdrawals:usd(withdrawals),net:usd(signedSum(deposits,-withdrawals)),
    held:usd(held),transfers:usd(transfers),transferCount,reconciliation,uncovered,
    trends}
}
export function financialRowDate(r:OversightRow) {return r.status==='completed' && r.completedAt?r.completedAt:r.createdAt}
export function createFinancialOversight(session:PortalSession,services:PortalServices,
  directory:ReturnType<typeof createClientDirectory>,approvals:ApprovalCenter) {
  function auth(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,'financial-oversight:view') || !hasPermission(session,permission) ||
      session.user.id!==demoProfile('SUPER_ADMIN').id) throw new Error('Financial oversight access required.')
  }
  async function load(signal:AbortSignal) {
    auth('financial-oversight:view',signal)
    const clients=[]
    let page=1,pages:number
    do {
      const p=await directory.list({page,size:50},signal)
      clients.push(...p.items.filter(c=>c.source==='shared'));pages=p.pages;page++
    } while(page<=pages)
    const groups=await Promise.all(clients.map(async c=>{
      const [accounts,withdrawalAccounts,transfers,movements,depositRequests,withdrawalRequests]=await Promise.all([
        services.accounts.list(c.id,signal),services.withdrawals.accounts(c.id,signal),
        services.transfers.list(c.id,signal),services.financialEvidence.movements(c.id,signal),
        services.deposits.list(c.id,signal),services.withdrawals.list(c.id,signal)])
      const owned=new Map(accounts.items.map(a=>[a.id,a]))
      const deposits=new Map(depositRequests.filter(d=>d.ownerId===c.id && owned.has(d.accountId)).map(d=>[d.id,d]))
      const withdrawals=new Map(withdrawalRequests.filter(w=>w.ownerId===c.id && owned.has(w.accountId)).map(w=>[w.id,w]))
      const transferMap=new Map(transfers.filter(t=>t.ownerId===c.id && owned.has(t.sourceId) && owned.has(t.destinationId)).map(t=>[t.id,t]))
      const movementIndex=new Map<string,Evidence[]>()
      for(const m of movements) movementIndex.set(m.transactionId,[...(movementIndex.get(m.transactionId)??[]),m])
      const rows:OversightRow[]=[]
      const ids=new Set<string>()
      const seenCursors=new Set<string>()
      let cursor:string|undefined, count=0
      do {
        const p=await services.history.list(c.id,{limit:100,cursor},signal)
        count+=p.items.length
        if(count>10000 || p.nextCursor && seenCursors.has(p.nextCursor)) throw new Error('Financial history exceeds the local inspection limit.')
        if(p.nextCursor) seenCursors.add(p.nextCursor)
        cursor=p.nextCursor
        for(const h of p.items) {
          const account=owned.get(h.accountId)
          if(!account || !Number.isFinite(Date.parse(h.createdAt)) || !valid(h.amount) || !valid(h.requested)) continue
          const d=h.type==='deposit' && deposits.get(h.id)?.accountId===account.id?deposits.get(h.id):undefined
          const w=h.type==='withdrawal' && withdrawals.get(h.id)?.accountId===account.id?withdrawals.get(h.id):undefined
          const candidate=h.type==='transfer'?transferMap.get(h.id):undefined
          const t=candidate?.sourceId===account.id && owned.get(candidate.destinationId)?.kind===account.kind?candidate:undefined
          const missingSource=!h.legacy && !d && !w && !t
          const destination=t?owned.get(t.destinationId):null
          const completion=h.legacy || missingSource?null:h.history.find(e=>e.status==='completed' && Number.isFinite(Date.parse(e.at)))?.at??null
          const reservation=w?reservationFor(w):t?transferReservation(t):null
          const fee=d?d.amounts.providerFee && d.amounts.brokerageFee?usd(safeAdd(d.amounts.providerFee.minor,d.amounts.brokerageFee.minor)):null:
            w?w.amounts.providerFee && w.amounts.brokerageFee?usd(safeAdd(w.amounts.providerFee.minor,w.amounts.brokerageFee.minor)):null:t?t.quote.fee:null
          const row:OversightRow={id:h.id,clientId:c.id,clientReference:c.reference,accountId:account.id,
            accountReference:account.reference,destinationReference:destination?.reference??null,environment:account.kind,
            type:h.type,status:h.status,createdAt:h.createdAt,completedAt:completion,requested:positive(h.requested)!,
            fee:positive(fee),debit:w?positive(w.amounts.debit):t?positive(t.quote.debit):null,
            credit:d?positive(d.amounts.credited):t?positive(t.quote.credit):null,payout:w?positive(w.amounts.payout):null,
            legacy:!!h.legacy,reservation:reservation?{...reservation,amount:positive(reservation.amount)!}:null,observations:[]}
          row.observations=checkMovements(row,t?.destinationId??null,movementIndex.get(row.id)??[])
          if(missingSource) row.observations.push('Source request reference is missing or mismatched.')
          if(!h.legacy && h.history.at(-1)?.status!==h.status) row.observations.push('Source status differs from its latest recorded event.')
          if(ids.has(row.id)) throw new Error('Ambiguous financial reference.')
          ids.add(row.id)
          rows.push(row)
        }
      } while(cursor)
      // Read the authoritative availability once per owner. It includes both hold types.
      return {rows,availability:withdrawalAccounts.filter(a=>owned.has(a.account.id)).map(a=>({
        accountId:c.id+'~'+a.account.id,available:positive(a.funds.available)!}))}
    }))
    signal.throwIfAborted()
    const rows=groups.flatMap(g=>g.rows)
    if(new Set(rows.map(r=>r.id)).size!==rows.length) throw new Error('Ambiguous financial reference.')
    return {rows,availability:new Map(groups.flatMap(g=>g.availability.map(a=>[a.accountId,a.available] as const)))}
  }
  function filter(rows:OversightRow[],q:FinancialQuery) {
    const {start,end}=boundaries(q),term=q.search?.trim().toLowerCase()??''
    return rows.filter(r=>{
      const at=Date.parse(financialRowDate(r))
      return at>=start && at<end && (!q.type || r.type===q.type) && (!q.status || r.status===q.status) &&
        (!q.client || r.clientReference.toLowerCase()===q.client.toLowerCase()) &&
        (!q.account || [r.accountReference,r.destinationReference].some(v=>v?.toLowerCase()===q.account!.toLowerCase())) &&
        (!term || [r.id,r.clientReference,r.accountReference,r.destinationReference??'',r.type].some(v=>v.toLowerCase().includes(term)))
    })
  }
  function sorted(rows:OversightRow[],q:FinancialQuery) {
    const dir=q.direction==='asc'?1:-1
    return rows.sort((a,b)=>dir*(q.sort==='amount'?a.requested.minor-b.requested.minor:
      q.sort==='reference'?a.id.localeCompare(b.id):q.sort==='status'?a.status.localeCompare(b.status):
      financialRowDate(a).localeCompare(financialRowDate(b))) || a.id.localeCompare(b.id))
  }
  return {
    async reportRows(signal:AbortSignal) {
      auth('financial-oversight:history:view',signal)
      return (await load(signal)).rows
    },
    async summary(period:FinancialPeriod,signal:AbortSignal) {return summarizeFinancial((await load(signal)).rows,period)},
    async fundingComparison(period:FinancialPeriod,signal:AbortSignal) {
      const {rows}=await load(signal),{start,previous}=boundaries(period)
      const current=summarizeFinancial(rows,period),prior=summarizeFinancial(rows,{
        from:new Date(previous).toISOString().slice(0,10),to:new Date(start-86400000).toISOString().slice(0,10)})
      const trend=(a:Money,b:Money)=>({value:a,change:b.minor?Number((BigInt(a.minor)-BigInt(b.minor))*10000n/BigInt(b.minor))/100:null})
      return {deposits:trend(current.deposits,prior.deposits),withdrawals:trend(current.withdrawals,prior.withdrawals)}
    },
    async dashboard(q:FinancialQuery,signal:AbortSignal) {
      const {rows:all,availability}=await load(signal),matches=sorted(filter(all,q),q),size=[10,25,50].includes(q.size??10)?q.size??10:10
      const pages=Math.max(1,Math.ceil(matches.length/size)),page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
      return {summary:summarizeFinancial(all,q),total:matches.length,page,pages,items:matches.slice((page-1)*size,page*size),
        reservations:all.filter(r=>r.reservation).map(r=>({id:r.id,clientReference:r.clientReference,accountReference:r.accountReference,
          type:r.type,state:r.reservation!.state,amount:r.reservation!.amount,available:availability.get(r.clientId+'~'+r.accountId)??null})),
        reconciliation:filter(all,q).filter(r=>r.observations.length).map(r=>({id:r.id,observations:r.observations})),
        legacyCount:filter(all,q).filter(r=>r.legacy).length}
    },
    async detail(id:string,signal:AbortSignal) {
      auth('financial-oversight:history:view',signal)
      const r=(await load(signal)).rows.find(r=>r.id===id)
      if(!r) return null
      const history=await services.history.detail(r.clientId,id,signal)
      if(!history || history.accountId!==r.accountId || history.type!==r.type) return null
      const review=hasPermission(session,'approvals:view') && r.type!=='transfer' && !r.legacy?
        await approvals.get(r.type+'~'+r.id,signal):null
      return {row:r,history:history.history.filter(e=>Number.isFinite(Date.parse(e.at))).map(({status,at}):HistoryEntry=>({status,at})),
        review:review && review.clientId===r.clientId?review.reviewStatus:null}
    },
    async exportRows(q:FinancialQuery,signal:AbortSignal) {
      auth('financial-oversight:export',signal)
      const rows=sorted(filter((await load(signal)).rows,q),q)
      const columns=['Reference','Client reference','Account reference','Destination account','Type','Environment','Requested minor units','Currency','Status','Date UTC']
      const data=rows.map(r=>[r.id,r.clientReference,r.accountReference,r.destinationReference??'',r.type,r.environment,
        String(r.requested.minor),r.requested.currency,r.status,financialRowDate(r)])
      return {count:rows.length,columns,csv:csvRows([['Notice','Simulated financial metadata'],['From UTC',q.from,'To UTC',q.to],
        ['Filters',JSON.stringify({search:q.search,type:q.type,status:q.status,client:q.client,account:q.account})],columns,...data])}
    },
    initialPeriod:()=>periodFor('1M'),
  }
}
