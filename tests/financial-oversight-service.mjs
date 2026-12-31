import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:base}=await import('../src/dashboard/demoServices.ts')
const {MockFinancialRepository}=await import('../src/dashboard/mockFinancialRepository.ts')
const {createMockDeposits}=await import('../src/dashboard/mockDeposits.ts')
const {createMockWithdrawalOperations}=await import('../src/dashboard/mockWithdrawals.ts')
const {createMockTransfers}=await import('../src/dashboard/mockTransfers.ts')
const {depositOptions}=await import('../src/dashboard/depositConfig.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const {createFinancialOversight,summarizeFinancial,checkMovements}=await import('../src/dashboard/super-admin/financialOversight.ts')
const {periodFor}=await import('../src/dashboard/super-admin/analytics.ts')
const {csvRows}=await import('../src/dashboard/reports/export.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const owner='demo-client',signal=new AbortController().signal
const permissions=['platform:view','clients:view','deposits:view','withdrawals:view','trading-accounts:view',
  'financial-oversight:view','financial-oversight:history:view','financial-oversight:export',
  'approvals:view','approvals:review','withdrawals:review']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const options={...depositOptions,methods:depositOptions.methods.map(m=>m.id==='bank'?{...m,fees:{providerMinor:25,brokerageMinor:10}}:m)}
const repo=new MockFinancialRepository(()=>window.localStorage,()=>{},options)
const deposits=createMockDeposits(repo,id=>id===owner,async(id,s)=>(await base.accounts.list(id,s)).items,base.verification,options)
const services={...base,deposits}
function make(s=session,svc=services) {
  const dir=createClientDirectory(s,svc),approvals=createApprovalCenter(s,svc,dir,()=>window.localStorage,()=>{})
  return {fo:createFinancialOversight(s,svc,dir,approvals),approvals}
}
const {fo,approvals}=make(),period=periodFor('1D')
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  await assert.rejects(make({...session,role}).fo.summary(period,signal),/access/)
}
for(const permission of ['financial-oversight:view','deposits:view','withdrawals:view','trading-accounts:view'])
  await assert.rejects(make({...session,permissions:permissions.filter(p=>p!==permission)}).fo.summary(period,signal),/access/)
assert.equal(hasPermission(session,'financial-oversight:unknown'),false)
await assert.rejects(make({...session,user:{id:'foreign'}}).fo.summary(period,signal),/access/)
records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
const accounts=(await base.accounts.list(owner,signal)).items,eligibility=await base.verification.eligibility(owner,signal)
const d=await deposits.submit(owner,{accountId:'live-start',methodId:'bank',amount:'100.25'},randomUUID(),signal)
await repo.transition(owner,{reviewerId:'fixture',transactionId:d.id,status:'completed'},['finance:simulate'])
const draft={accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'200.50'}
const w=await base.withdrawals.submit(owner,draft,randomUUID(),signal)
const held=await base.withdrawals.submit(owner,{...draft,amount:'10'},randomUUID(),signal)
const cancelled=await base.withdrawals.submit(owner,{...draft,amount:'5'},randomUUID(),signal)
await base.withdrawals.cancel(owner,cancelled.id,signal)
const ops=createMockWithdrawalOperations(repo),executor={id:'fixture-executor',permissions:['finance:execute-payout']}
await ops.review.decide({id:'fixture-reviewer',permissions:['finance:review-withdrawal']},owner,w.id,{status:'approved'})
await ops.payouts.record(executor,owner,w.id,{status:'processing',attemptId:'fixture-payout'})
await ops.payouts.record(executor,owner,w.id,{status:'completed',attemptId:'fixture-payout'})
const transfer=await base.transfers.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'20'},randomUUID(),signal)
const pendingTransfer=createMockTransfers(repo,id=>id===owner,()=>accounts,()=>eligibility,()=> 'clear',undefined,false)
await pendingTransfer.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'30'},randomUUID(),signal)
await deposits.submit(owner,{accountId:'live-start',methodId:'bank',amount:'99'},randomUUID(),signal)
const snapshot=async()=>structuredClone({raw:records.get('foxnance.demo-financial.v1.'+owner),
  accounts:await base.accounts.list(owner,signal),funds:await base.withdrawals.accounts(owner,signal),
  transfers:await base.transfers.list(owner,signal),history:await base.history.list(owner,{},signal),
  kyc:await base.verification.current(owner,signal)})
const before=await snapshot(),data=await fo.dashboard({...period,size:10},signal)
const noRowQueries={...services,
  deposits:{...services.deposits,forAccount(){throw new Error('Unexpected per-account read')}},
  withdrawals:{...services.withdrawals,forAccount(){throw new Error('Unexpected per-account read')}}}
assert.equal((await make(session,noRowQueries).fo.dashboard(period,signal)).total,data.total)
assert.equal(data.summary.deposits.minor,10025)
assert.equal(data.summary.withdrawals.minor,20050)
assert.equal(data.summary.net.minor,-10025)
assert.equal(data.summary.held.minor,1000)
assert.equal(data.summary.transferCount,1)
assert.equal(data.summary.transfers.minor,2000)
assert.equal(data.items.filter(r=>r.id===transfer.id).length,1)
assert.equal(data.reservations.filter(r=>r.state==='held' && r.type==='transfer').length,1)
assert.equal(data.reservations.find(r=>r.id===cancelled.id).state,'released')
assert.equal(data.reservations.find(r=>r.id===w.id).state,'consumed')
assert.equal(data.reservations.find(r=>r.id===held.id).available.minor,
  (await base.withdrawals.accounts(owner,signal)).find(a=>a.account.id==='live-start').funds.available.minor)
assert.equal((await fo.dashboard({...period,search:transfer.id, type:'transfer'},signal)).total,1)
assert.equal(await fo.detail('foreign',signal),null)
assert.equal((await fo.detail(w.id,signal)).row.payout.minor,20050)
assert.ok((await fo.detail('tx-001',signal)).row.legacy)
assert.ok(checkMovements({...data.items.find(r=>r.id===w.id)},null,[]).some(x=>x.includes('match')))
assert.equal((await fo.dashboard({...period,from:'2020-01-01',to:'2020-01-02'},signal)).summary.held.minor,1000)
const approval=await approvals.get('withdrawal~'+held.id,signal)
await approvals.decide({operationId:randomUUID(),requestId:approval.id,expectedVersion:0,sourceRevision:approval.revision,
  outcome:'rejected',reason:'Sample review'},signal)
assert.deepEqual(await snapshot(),before)
const csv=await fo.exportRows({...period,search:held.id,page:999},signal)
assert.equal(csv.count,1)
assert.ok(!csv.csv.includes('Sample review'))
assert.ok(csvRows([['=SUM(1,2)','"quoted"','@cmd','-12.5']]).includes('"\'=SUM'))
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='financial-oversight:export')}).fo.exportRows(period,signal),/access/)
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='financial-oversight:history:view')}).fo.detail(w.id,signal),/access/)
const row=data.items.find(r=>r.id===w.id)
assert.throws(()=>summarizeFinancial([{...row,type:'deposit',credit:{minor:1,currency:'EUR'}}],period))
assert.throws(()=>summarizeFinancial([{...row,type:'deposit',credit:{minor:Number.MAX_SAFE_INTEGER,currency:'USD'}},
  {...row,type:'deposit',credit:{minor:1,currency:'USD'}}],period))
assert.equal(summarizeFinancial([{...row,environment:'demo'}],period).withdrawals.minor,0)
assert.equal(summarizeFinancial([{...row,legacy:true,completedAt:null}],period).uncovered,1)
assert.throws(()=>summarizeFinancial([], {from:'2025-02-30',to:'2025-03-01'}))
const foreign={...services,history:{...services.history,async list(id,q,s) {
  const page=await services.history.list(id,q,s)
  return {...page,items:[...page.items,{...page.items[0],id:'foreign',accountId:'foreign-account'}]}
}}}
assert.equal((await make(session,foreign).fo.dashboard(period,signal)).total,data.total)
console.log('PASS financial oversight totals, coverage, ownership, export, authorization and financial invariants')
