import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:s}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const {createTradingManagement,tradingOversightKey}=await import('../src/dashboard/super-admin/tradingManagement.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const permissions=['platform:view','clients:view','approvals:view','approvals:review','trading-accounts:view',
  'trading-accounts:history:view','trading-accounts:review','trading-accounts:notes:create']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal, owner='demo-client'
function make(user=session,services=s,storage=()=>window.localStorage) {
  const directory=createClientDirectory(user,services)
  return createTradingManagement(user,services,directory,createApprovalCenter(user,services,directory),storage,()=>{})
}
const service=make()
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  const denied=make({...session,role})
  await assert.rejects(denied.listAccounts({},signal),/access/)
  await assert.rejects(denied.getAccountFinancialSummary('live-start',signal),/access/)
  await assert.rejects(denied.getAccountTransactions('live-start',{},signal),/access/)
  assert.equal(hasPermission({...session,role},'trading-accounts:review'),false)
}
assert.equal(hasPermission(session,'trading-accounts:unknown'),false)
await assert.rejects(make({...session,user:{id:'foreign'}}).listAccounts({},signal),/access/)
const viewOnly=make({...session,permissions:['platform:view','clients:view','trading-accounts:view']})
await assert.rejects(viewOnly.getAccountTransactions('live-start',{},signal),/access/)
await assert.rejects(viewOnly.manage({},signal),/access/)
assert.deepEqual((await service.listAccounts({},signal)).summary,{total:3,activeLive:2,demo:1,pending:0})
assert.equal((await service.listAccounts({kind:'demo'},signal)).total,1)
assert.equal((await service.listAccounts({search:'784564'},signal)).items[0].account.id,'live-start')
const first=(await service.getAccount('live-start',signal))
assert.equal((await service.listAccounts({search:first.owner.reference},signal)).total,3)
assert.equal((await service.listAccounts({status:'pending'},signal)).total,0)
assert.equal((await service.listAccounts({search:'not a real account'},signal)).total,0)
assert.equal(await service.getAccount('other-client-account',signal),null)
await assert.rejects(service.getAccountFinancialSummary('other-client-account',signal),/unavailable/)
const foreign={...s,accounts:{...s.accounts,async detail(){return null}}}
assert.equal(await make(session,foreign).getAccount('live-start',signal),null)
const duplicate={...s,accounts:{...s.accounts,async list(id,sg){
  const p=await s.accounts.list(id,sg);return {items:[...p.items,p.items[0]]}
}}}
assert.equal(await make(session,duplicate).getAccount('live-prime',signal),null)
records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
const options=await s.accounts.creation.options(signal),type=options.types[0]
const live=await s.accounts.creation.submit(owner,{kind:'live',typeId:type.id,platform:'MT5',currency:'USD',
  leverage:type.maxLeverage,virtualBalanceMinor:null},randomUUID(),signal)
const demo=await s.accounts.creation.submit(owner,{kind:'demo',typeId:type.id,platform:'MT5',currency:'USD',
  leverage:type.maxLeverage,virtualBalanceMinor:options.demoBalances[0].minor},randomUUID(),signal)
const wd=await s.withdrawals.submit(owner,{accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'},randomUUID(),signal)
const transfer=await s.transfers.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'100'},randomUUID(),signal)
const all=await service.listAccounts({sort:'reference',size:10},signal)
assert.equal(all.total,5)
assert.deepEqual(all.summary,{total:5,activeLive:2,demo:2,pending:1})
assert.equal((await service.listAccounts({pending:true},signal)).items[0].account.id,live.accountId)
assert.equal((await service.getAccount(demo.accountId,signal)).account.kind,'demo')
assert.equal((await service.getApproval(live.accountId,signal)).sourceReference,live.request.id)
const beforeReview=await service.getApproval(live.accountId,signal)
const directory=createClientDirectory(session,s),center=createApprovalCenter(session,s,directory,()=>window.localStorage,()=>{})
await center.decide({operationId:randomUUID(),requestId:beforeReview.id,expectedVersion:0,
  sourceRevision:beforeReview.revision,outcome:'approved_for_followup',reason:''},signal)
assert.equal((await service.getApproval(live.accountId,signal)).reviewStatus,'approved_for_followup')
assert.equal((await service.getAccount(live.accountId,signal)).account.status,'pending')
assert.deepEqual(await service.getAccountFinancialSummary(live.accountId,signal),{balance:null,equity:null,reserved:null,available:null})
const funds=(await s.withdrawals.accounts(owner,signal)).find(a=>a.account.id==='live-start').funds
const financial=await service.getAccountFinancialSummary('live-start',signal)
assert.deepEqual(financial.reserved,funds.reserved)
assert.deepEqual(financial.available,funds.available)
assert.ok(financial.reserved.minor>=10000)
assert.deepEqual(financial.balance,(await s.accounts.detail(owner,'live-start',signal)).balance)
assert.equal((await service.getAccountFinancialSummary('demo-start',signal)).available,null)
const tx=await service.getAccountTransactions('live-start',{limit:1},signal)
assert.equal(tx.items.length,1)
assert.ok(tx.total>=2)
const txs=await service.getAccountTransactions('live-start',{limit:50},signal)
assert.equal(txs.items.filter(t=>t.id===transfer.id).length,1)
assert.ok(txs.items.some(t=>t.id===wd.id && t.status==='pending_review'))
const foreignHistory={...s,history:{...s.history,async list(id,q,sg){
  const p=await s.history.list(id,q,sg);return {...p,items:[...p.items,{...p.items[0],accountId:'foreign',destinationId:'foreign'}]}
}}}
await assert.rejects(make(session,foreignHistory).getAccountTransactions('live-start',{},signal),/scope/)
assert.ok(txs.items.every(t=>t.accountId==='live-start'||t.destinationId==='live-start'))
assert.equal((await service.getAccountActivity('live-start',signal)).length,1)
const snapshot=async()=>structuredClone({accounts:await s.accounts.list(owner,signal),funds:await s.withdrawals.accounts(owner,signal),
  history:await s.history.list(owner,{},signal),kyc:await s.verification.current(owner,signal),
  requests:await s.accounts.creation.requests(owner,signal),financial:records.get('foxnance.demo-financial.v1.'+owner)})
const before=await snapshot()
const command={operationId:randomUUID(),accountId:'live-start',expectedVersion:0,action:'flag',reason:'Review sample account'}
await assert.rejects(service.manage({...command,reason:' '},signal),/reason/)
await assert.rejects(service.manage({...command,accountId:'other-client-account'},signal),/unavailable/)
await assert.rejects(service.manage({...command,action:'unknown'},signal),/valid/)
const race=await Promise.allSettled([service.manage(command,signal),service.manage({...command,operationId:randomUUID()},signal)])
assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
await assert.rejects(service.manage(command,signal),/submitted/)
await assert.rejects(service.manage({...command,operationId:randomUUID()},signal),/changed/)
await assert.rejects(service.manage({...command,operationId:randomUUID(),expectedVersion:1},signal),/already/)
await service.manage({...command,operationId:randomUUID(),expectedVersion:1,action:'note'},signal)
await service.manage({...command,operationId:randomUUID(),expectedVersion:2,action:'clear'},signal)
await service.manage({...command,operationId:randomUUID(),expectedVersion:3,action:'restriction-request'},signal)
assert.equal((await make().getManagementState('live-start',signal)).version,4)
assert.equal((await make().getManagementState('live-start',signal)).flagged,false)
assert.deepEqual(await snapshot(),before)
const raw=records.get(tradingOversightKey)
records.set(tradingOversightKey,'{bad')
await assert.rejects(service.getManagementState('live-start',signal),/invalid/)
records.set(tradingOversightKey,raw)
const broken=make(session,s,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}}))
await assert.rejects(broken.manage(command,signal),/save/)
for(let n=0;n<12;n++) await s.accounts.creation.submit(owner,{kind:'live',typeId:type.id,platform:'MT5',
  currency:'USD',leverage:type.maxLeverage,virtualBalanceMinor:null},randomUUID(),signal)
const p1=await service.listAccounts({size:10,page:1},signal),p2=await service.listAccounts({size:10,page:2},signal)
assert.equal(p1.pages,2)
assert.equal(new Set([...p1.items,...p2.items].map(r=>r.account.id)).size,p1.total)
assert.deepEqual(await service.listAccounts({sort:'owner',direction:'desc'},signal),
  await service.listAccounts({sort:'owner',direction:'desc'},signal))
console.log('PASS trading directory, ownership, financial integrity, approval, authorization, oversight, persistence and pagination')
