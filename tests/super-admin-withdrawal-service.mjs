import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:services}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter,approvalStoreKey}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const {createWithdrawalManagement}=await import('../src/dashboard/super-admin/withdrawalManagement.ts')
const {MockFinancialRepository}=await import('../src/dashboard/mockFinancialRepository.ts')
const {createMockWithdrawalOperations}=await import('../src/dashboard/mockWithdrawals.ts')
const {createMockTransfers}=await import('../src/dashboard/mockTransfers.ts')
const {withdrawalOptions,withdrawalQuote}=await import('../src/dashboard/withdrawalConfig.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const owner='demo-client',signal=new AbortController().signal
const permissions=['platform:view','clients:view','withdrawals:view','withdrawals:review','withdrawals:history:view',
  'approvals:view','approvals:review','approvals:history:view']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
function make(user=session,svc=services,storage=()=>window.localStorage) {
  const directory=createClientDirectory(user,svc),approvals=createApprovalCenter(user,svc,directory,storage,()=>{})
  return {manager:createWithdrawalManagement(user,svc,directory,approvals),approvals}
}
const {manager,approvals}=make()
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  await assert.rejects(make({...session,role}).manager.listWithdrawals({},signal),/access/)
  assert.equal(hasPermission({...session,role},'withdrawals:review'),false)
}
await assert.rejects(make({...session,user:{id:'other'}}).manager.listWithdrawals({},signal),/access/)
await assert.rejects(make({...session,permissions:['platform:view','clients:view']}).manager.listWithdrawals({},signal),/access/)
assert.equal(hasPermission(session,'withdrawals:execute'),false)
assert.equal((await manager.listWithdrawals({},signal)).total,0)
records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
const baseAccounts=(await services.accounts.list(owner,signal)).items
const eligibility=await services.verification.eligibility(owner,signal)
const draft={accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100.25'}
const submit=()=>services.withdrawals.submit(owner,draft,randomUUID(),signal)
const held=await submit(),rejected=await submit(),cancelled=await submit(),completed=await submit(),reconcile=await submit()
const repo=new MockFinancialRepository(()=>window.localStorage,()=>{})
const ops=createMockWithdrawalOperations(repo)
const reviewer={id:'fixture-reviewer',permissions:['finance:review-withdrawal']}
const executor={id:'fixture-executor',permissions:['finance:execute-payout']}
for(const r of [completed,reconcile]) {
  await ops.review.decide(reviewer,owner,r.id,{status:'approved'})
  await ops.payouts.record(executor,owner,r.id,{status:'processing',attemptId:r.id})
  await ops.payouts.record(executor,owner,r.id,{status:r===completed?'completed':'reconciliation_required',attemptId:r.id})
}
await services.withdrawals.cancel(owner,cancelled.id,signal)
const pendingTransfers=createMockTransfers(repo,id=>id===owner,()=>baseAccounts,()=>eligibility,()=> 'clear',undefined,false)
await pendingTransfers.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'50'},randomUUID(),signal)
await services.deposits.submit(owner,{accountId:'live-start',methodId:'bank',amount:'10'},randomUUID(),signal)
const result=await manager.listWithdrawals({},signal)
assert.equal(result.total,5)
assert.deepEqual(result.summary,{total:5,pending:2,completed:1,held:[{currency:'USD',minor:30075}]})
assert.equal((await manager.getReservation(completed.id,signal)).reservation.state,'consumed')
assert.equal((await manager.getReservation(cancelled.id,signal)).reservation.state,'released')
const reservation=await manager.getReservation(reconcile.id,signal)
assert.equal(reservation.reservation.state,'held')
assert.deepEqual(reservation.funds,(await services.withdrawals.accounts(owner,signal)).find(a=>a.account.id===draft.accountId).funds)
assert.equal(reservation.funds.reserved.minor,35075)
for(const search of [held.id,'FX10045678','John Doe','MT5-784564'])
  assert.ok((await manager.listWithdrawals({search},signal)).total>0)
assert.equal((await manager.listWithdrawals({status:'completed',reservation:'consumed'},signal)).total,1)
assert.equal((await manager.listWithdrawals({search:'missing'},signal)).total,0)
assert.equal((await manager.listWithdrawals({from:'2099-01-01'},signal)).summary.held[0].minor,30075)
assert.equal(await manager.getWithdrawal('wd-foreign',signal),null)
assert.deepEqual((await manager.getTimeline(completed.id,signal)).map(e=>e.status),['pending_review','approved','processing','completed'])
const account=(await services.withdrawals.accounts(owner,signal)).find(a=>a.account.id===draft.accountId)
for(const treatment of ['on_top','from_payout']) {
  const options={...withdrawalOptions,methods:withdrawalOptions.methods.map(m=>m.id==='bank'?
    {...m,fees:{providerMinor:25,brokerageMinor:10,treatment}}:m)}
  const q=withdrawalQuote(draft,account,options)
  assert.equal(q.debit.minor,treatment==='on_top'?10060:10025)
  assert.equal(q.payout.minor,treatment==='on_top'?10025:9990)
}
const missing=withdrawalQuote({...draft,methodId:'wallet',destinationId:'sample-wallet-1'},account,withdrawalOptions)
assert.equal(missing.providerFee,null)
assert.throws(()=>withdrawalQuote(draft,account,{...withdrawalOptions,methods:[]}),/currency/)
const foreign={...services,withdrawals:{...services.withdrawals,async forAccount(id,account,s) {
  const rows=await services.withdrawals.forAccount(id,account,s)
  return [...rows,{...held,ownerId:'foreign',id:'wd-'+randomUUID()},{...held,accountId:'foreign',id:'wd-'+randomUUID()},
    {...held,id:'wd-'+randomUUID(),amounts:{...held.amounts,requested:{minor:1,currency:'EUR'}}}]
}}}
assert.equal((await make(session,foreign).manager.listWithdrawals({},signal)).total,5)
const snapshot=async()=>structuredClone({raw:records.get('foxnance.demo-financial.v1.'+owner),
  accounts:await services.accounts.list(owner,signal),funds:await services.withdrawals.accounts(owner,signal),
  transfers:await services.transfers.accounts(owner,signal),history:await services.history.list(owner,{},signal),
  kyc:await services.verification.current(owner,signal),eligibility:await services.verification.eligibility(owner,signal)})
const before=await snapshot()
const available=(await manager.getReservation(held.id,signal)).funds.available.minor
await assert.rejects(services.transfers.submit(owner,{sourceId:draft.accountId,destinationId:'live-prime',
  amount:((available+1)/100).toFixed(2)},randomUUID(),signal),/Insufficient/)
assert.deepEqual(await snapshot(),before)
const command=async r=>{const row=await manager.getWithdrawal(r.id,signal);return {withdrawalId:r.id,operationId:randomUUID(),
  expectedVersion:row.review.version,sourceRevision:row.review.revision,outcome:'approved_for_followup',reason:''}}
const approve=await command(held),reject=await command(rejected)
await assert.rejects(manager.submitReview({...reject,outcome:'rejected',reason:' '},signal),/reason/)
await assert.rejects(manager.submitReview({...approve,sourceRevision:'stale'},signal),/changed/)
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='withdrawals:review')}).manager.submitReview(approve,signal),/access/)
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='withdrawals:history:view')}).manager.getTimeline(held.id,signal),/access/)
const noReview=make({...session,permissions:permissions.filter(p=>p!=='withdrawals:review')}).approvals
await assert.rejects(noReview.decide({operationId:randomUUID(),requestId:'withdrawal~'+held.id,
  expectedVersion:0,sourceRevision:approve.sourceRevision,outcome:'approved_for_followup',reason:''},signal),/access/)
const ambiguous={...services,withdrawals:{...services.withdrawals,async forAccount(id,account,s) {
  const rows=await services.withdrawals.forAccount(id,account,s)
  return account===draft.accountId?[...rows,held]:rows
}}}
assert.equal(await make(session,ambiguous).manager.getWithdrawal(held.id,signal),null)
assert.equal(await make(session,ambiguous).approvals.get('withdrawal~'+held.id,signal),null)
const race=await Promise.allSettled([manager.submitReview(approve,signal),manager.submitReview({...approve,operationId:randomUUID()},signal)])
assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
await manager.submitReview({...reject,outcome:'rejected',reason:'Sample review mismatch'},signal)
assert.equal((await approvals.get('withdrawal~'+held.id,signal)).reviewStatus,'approved_for_followup')
assert.equal((await make().manager.getReviewHistory(rejected.id,signal))[0].next,'rejected')
assert.deepEqual(await snapshot(),before)
const stale=await submit(),staleCommand=await command(stale)
await services.withdrawals.cancel(owner,stale.id,signal)
await assert.rejects(manager.submitReview(staleCommand,signal),/unavailable|changed/)
assert.equal((await manager.getReservation(stale.id,signal)).reservation.state,'released')
const next=await submit(),nextCommand=await command(next)
await assert.rejects(make(session,services,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}})).manager.submitReview(nextCommand,signal),/save/)
for(let i=0;i<11;i++) await services.withdrawals.submit(owner,{...draft,amount:'1'},randomUUID(),signal)
const p1=await manager.listWithdrawals({sort:'reference',direction:'asc',size:10,page:1},signal)
const p2=await manager.listWithdrawals({sort:'reference',direction:'asc',size:10,page:2},signal)
assert.equal(p1.pages,2)
const sorted=[...p1.items,...p2.items].map(r=>r.id)
assert.equal(new Set(sorted).size,p1.total)
assert.deepEqual(sorted,[...sorted].sort((a,b)=>a.localeCompare(b)))
records.set(approvalStoreKey,'{broken')
await assert.rejects(manager.listWithdrawals({},signal),/invalid/)
console.log('PASS withdrawal oversight, reservations, ownership, review isolation, permissions and persistence')
