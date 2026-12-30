import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:base}=await import('../src/dashboard/demoServices.ts')
const {MockFinancialRepository}=await import('../src/dashboard/mockFinancialRepository.ts')
const {createMockDeposits}=await import('../src/dashboard/mockDeposits.ts')
const {depositOptions}=await import('../src/dashboard/depositConfig.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter,approvalStoreKey}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const {createDepositManagement}=await import('../src/dashboard/super-admin/depositManagement.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const owner='demo-client',signal=new AbortController().signal
const permissions=['platform:view','clients:view','deposits:view','deposits:review','deposits:history:view',
  'approvals:view','approvals:review','approvals:history:view','approvals:rules:view','approvals:rules:configure']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const options={...depositOptions,methods:depositOptions.methods.map(m=>m.id==='bank'?
  {...m,fees:{providerMinor:25,brokerageMinor:10}}:m)}
const repo=new MockFinancialRepository(()=>window.localStorage,()=>{},options)
const deposits=createMockDeposits(repo,id=>id===owner,async(id,s)=>(await base.accounts.list(id,s)).items,base.verification,options)
const services={...base,deposits}
function make(user=session,svc=services,storage=()=>window.localStorage) {
  const directory=createClientDirectory(user,svc),approvals=createApprovalCenter(user,svc,directory,storage,()=>{})
  return {manager:createDepositManagement(user,svc,directory,approvals),approvals}
}
const {manager,approvals}=make()
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  await assert.rejects(make({...session,role}).manager.listDeposits({},signal),/access/)
  assert.equal(hasPermission({...session,role},'deposits:review'),false)
}
await assert.rejects(make({...session,user:{id:'other'}}).manager.listDeposits({},signal),/access/)
await assert.rejects(make({...session,permissions:['platform:view','clients:view']}).manager.listDeposits({},signal),/access/)
assert.equal(hasPermission(session,'deposits:unknown'),false)
assert.equal((await manager.listDeposits({},signal)).total,0)
records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
const draft={accountId:'live-start',methodId:'bank',amount:'100.25'}
const submit=()=>deposits.submit(owner,draft,randomUUID(),signal)
const pending=await submit(),complete=await submit()
const transition=(r,status)=>repo.transition(owner,{reviewerId:'fixture-reviewer',transactionId:r.id,status},['finance:simulate'])
await transition(complete,'processing')
await transition(complete,'completed')
for(const status of ['failed','rejected','cancelled','expired','processing']) await transition(await submit(),status)
// The standard unconfigured quote retains null fees and credit.
const unquoted=await base.deposits.submit(owner,{...draft,methodId:'card'},randomUUID(),signal)
await base.withdrawals.submit(owner,{accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'},randomUUID(),signal)
await base.transfers.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'50'},randomUUID(),signal)
const list=await manager.listDeposits({size:10},signal)
assert.equal(list.total,8)
assert.deepEqual(list.summary,{total:8,pending:3,completed:1,completedAmounts:[{currency:'USD',minor:10025}],unavailable:0})
for(const search of [pending.id,'MT5-784564','FX10045678','John Doe'])
  assert.ok((await manager.listDeposits({search},signal)).total>0,search)
assert.equal((await manager.listDeposits({status:'completed',method:'bank',sort:'amount',direction:'asc'},signal)).total,1)
assert.equal((await manager.listDeposits({status:'failed'},signal)).summary.completedAmounts.length,0)
assert.equal((await manager.listDeposits({search:'missing'},signal)).total,0)
assert.equal(await manager.getDeposit('unknown',signal),null)
assert.equal((await manager.getDeposit(unquoted.id,signal)).amounts.credited,null)
assert.equal((await manager.getDeposit(unquoted.id,signal)).amounts.providerFee,null)
assert.equal((await manager.getDeposit(pending.id,signal)).transactionReference,pending.id)
const wrongHistory={...services,history:{...services.history,async detail(){
  return {id:pending.id,type:'deposit',accountId:'foreign'}
}}}
assert.equal((await make(session,wrongHistory).manager.getDeposit(pending.id,signal)).transactionReference,null)
assert.equal((await manager.getPaymentMethod(pending.id,signal)).available,true)
assert.deepEqual((await manager.getDepositTimeline(complete.id,signal)).map(e=>e.status),['pending','processing','completed'])
const many=await Promise.all(Array.from({length:5},submit))
const p1=await manager.listDeposits({size:10,sort:'reference',direction:'asc',page:1},signal)
const p2=await manager.listDeposits({size:10,sort:'reference',direction:'asc',page:2},signal)
assert.equal(new Set([...p1.items,...p2.items].map(r=>r.id)).size,13)
const foreign={...services,deposits:{...deposits,async forAccount(id,account,s) {
  const rows=await deposits.forAccount(id,account,s)
  return [...rows,{...pending,id:'dep-'+randomUUID(),ownerId:'foreign'},
    {...pending,id:'dep-'+randomUUID(),accountId:'foreign'},
    {...pending,id:'dep-'+randomUUID(),amounts:{...pending.amounts,requested:{minor:1,currency:'EUR'}}}]
}}}
assert.equal((await make(session,foreign).manager.listDeposits({},signal)).total,13)
const ambiguous={...services,deposits:{...deposits,async forAccount(id,account,s) {
  const rows=await deposits.forAccount(id,account,s)
  return account==='live-prime'?[...rows,{...pending,accountId:account}]:rows
}}}
const duplicate=make(session,ambiguous)
assert.equal(await duplicate.manager.getDeposit(pending.id,signal),null)
assert.equal(await duplicate.approvals.get('deposit~'+pending.id,signal),null)
const snapshot=async()=>structuredClone({raw:records.get('foxnance.demo-financial.v1.'+owner),
  accounts:await base.accounts.list(owner,signal),funds:await base.withdrawals.accounts(owner,signal),
  history:await base.history.list(owner,{},signal),kyc:await base.verification.current(owner,signal),
  eligibility:await base.verification.eligibility(owner,signal)})
const before=await snapshot(),row=await manager.getDeposit(pending.id,signal)
assert.ok(row.review)
const input={depositId:row.id,operationId:randomUUID(),expectedVersion:row.review.version,
  sourceRevision:row.review.revision,outcome:'rejected',reason:'Sample review mismatch'}
await assert.rejects(manager.submitReview({...input,reason:' '},signal),/reason/)
await assert.rejects(manager.submitReview({...input,sourceRevision:'stale'},signal),/changed/)
await assert.rejects(manager.submitReview({...input,depositId:complete.id},signal),/unavailable/)
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='deposits:review')}).manager.submitReview(input,signal),/access/)
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='deposits:history:view')}).manager.getDepositTimeline(row.id,signal),/access/)
const race=await Promise.allSettled([manager.submitReview(input,signal),manager.submitReview({...input,operationId:randomUUID()},signal)])
assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
assert.equal((await approvals.get(row.review.id,signal)).reviewStatus,'rejected')
assert.equal((await manager.getReviewHistory(row.id,signal)).length,1)
assert.equal((await make().manager.getDeposit(row.id,signal)).status,'pending')
assert.deepEqual(await snapshot(),before)
const stale=await manager.getDeposit(many[0].id,signal)
await transition(many[0],'processing')
await assert.rejects(manager.submitReview({...input,depositId:stale.id,operationId:randomUUID(),
  expectedVersion:stale.review.version,sourceRevision:stale.review.revision},signal),/unavailable|changed/)
const next=await manager.getDeposit(many[1].id,signal)
const command={...input,depositId:next.id,operationId:randomUUID(),expectedVersion:next.review.version,
  sourceRevision:next.review.revision,outcome:'approved_for_followup',reason:''}
await assert.rejects(make(session,services,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}})).manager.submitReview(command,signal),/save/)
records.set(approvalStoreKey,'{broken')
await assert.rejects(manager.listDeposits({},signal),/invalid/)
records.delete(approvalStoreKey)
// Existing v1 approval stores remain readable with the new protected default.
const rules=(await approvals.rules(signal)).rules.map(({definition: _definition,version:_version,...r})=>r).filter(r=>r.id!=='deposit-review')
records.set(approvalStoreKey,JSON.stringify({schema:1,decisions:[],rules,ruleHistory:[]}))
assert.equal((await approvals.rules(signal)).rules.find(r=>r.id==='deposit-review').required,true)
await assert.rejects(approvals.configure({operationId:randomUUID(),id:'deposit-review',expectedVersion:0,
  required:false,approver:'SUPER_ADMIN',reason:'Disable'},signal),/protected/)
console.log('PASS deposit ownership, exact totals, review isolation, permissions, persistence and financial invariants')
