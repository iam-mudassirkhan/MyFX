import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:services}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter,approvalStoreKey}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const permissions=['platform:view','clients:view','trading-accounts:view','trading-accounts:review','kyc:history:view','withdrawals:view','withdrawals:review','withdrawals:history:view','kyc:view','kyc:review','approvals:view','approvals:review','approvals:rules:view',
  'approvals:rules:configure','approvals:history:view']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal,owner='demo-client'
const make=(s=session,src=services,storage=()=>window.localStorage)=>createApprovalCenter(s,src,createClientDirectory(s,src),storage,()=>{})
const center=make()
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  await assert.rejects(make({...session,role}).list({},signal),/access/)
  assert.equal(hasPermission({...session,role},'approvals:review'),false)
}
assert.equal(hasPermission(session,'approvals:unknown'),false)
await assert.rejects(make({...session,user:{id:'other'}}).list({},signal),/access/)
await assert.rejects(make({...session,permissions:['platform:view','clients:view','approvals:view']})
  .decide({},signal),/access/)
assert.equal((await center.list({},signal)).summary.pending,0)
records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
const draft={accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'}
const withdrawal=await services.withdrawals.submit(owner,draft,randomUUID(),signal)
const cancelled=await services.withdrawals.submit(owner,{...draft,amount:'10'},randomUUID(),signal)
const options=await services.accounts.creation.options(signal),type=options.types[0]
const account=await services.accounts.creation.submit(owner,{kind:'live',typeId:type.id,platform:'MT5',
  currency:'USD',leverage:type.maxLeverage,virtualBalanceMinor:null},randomUUID(),signal)
records.delete('foxnance.demo-kyc.v1.'+owner)
const kycDraft={profileId:'fictional-john',identity:'passport',identitySamples:[{sampleId:'sample-a',category:'passport',side:'single'}],
  address:'utility_bill',addressSample:{sampleId:'sample-b',category:'utility_bill',side:'single'},step:'review'}
await services.verification.saveDraft(owner,kycDraft,signal)
const kyc=await services.verification.submit(owner,kycDraft,randomUUID(),signal)
const list=await center.list({},signal)
assert.equal(list.total,4)
assert.equal(list.summary.sourcePending,4)
assert.equal(new Set(list.items.map(i=>i.id)).size,4)
const approvalsOnly=make({...session,permissions:['platform:view','clients:view','approvals:view','approvals:history:view']})
assert.equal((await approvalsOnly.list({},signal)).total,0)
assert.equal(await approvalsOnly.get('kyc~'+kyc.id,signal),null)
const accountItem=list.items.find(i=>i.kind==='account')
const viewOnlyAccount=make({...session,permissions:permissions.filter(p=>p!=='trading-accounts:review')})
await assert.rejects(viewOnlyAccount.decide({operationId:randomUUID(),requestId:accountItem.id,expectedVersion:0,
  sourceRevision:accountItem.revision,outcome:'approved_for_followup',reason:''},signal),/access/)
assert.ok(list.items.every(i=>i.clientId===owner && i.clientReference===list.items[0].clientReference))
assert.equal(list.items.find(i=>i.sourceReference===withdrawal.id).amount.currency,'USD')
assert.ok(list.items.some(i=>i.sourceReference===account.request.id && i.kind==='account'))
assert.ok(list.items.some(i=>i.sourceReference===kyc.id && i.kind==='kyc'))
assert.ok(!JSON.stringify(list).includes('sample-a'))
const foreign={...services,verification:{...services.verification,async current(id,s){
  const r=await services.verification.current(id,s)
  return {...r,requests:[...r.requests,{...r.requests[0],ownerId:'foreign',id:'kyc-'+randomUUID()}]}
}}}
assert.equal((await make(session,foreign).list({},signal)).total,4)
const item=list.items.find(i=>i.sourceReference===withdrawal.id)
const stale=list.items.find(i=>i.sourceReference===cancelled.id)
await services.withdrawals.cancel(owner,cancelled.id,signal)
const command={operationId:randomUUID(),requestId:item.id,expectedVersion:0,sourceRevision:item.revision,
  outcome:'approved_for_followup',reason:''}
await assert.rejects(center.decide({...command,outcome:'rejected',reason:' '},signal),/reason/)
await assert.rejects(center.decide({...command,requestId:stale.id,sourceRevision:stale.revision},signal),/unavailable/)
await assert.rejects(center.decide({...command,sourceRevision:'old'},signal),/changed/)
const snapshot=async()=>structuredClone({accounts:await services.accounts.list(owner,signal),
  funds:await services.withdrawals.accounts(owner,signal),history:await services.history.list(owner,{},signal),
  kyc:await services.verification.current(owner,signal),requests:await services.accounts.creation.requests(owner,signal),
  financial:records.get('foxnance.demo-financial.v1.'+owner)})
const before=await snapshot()
assert.ok(before.funds.some(a=>a.funds.reserved.minor===10000))
const race=await Promise.allSettled([center.decide(command,signal),center.decide({...command,operationId:randomUUID()},signal)])
assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
await assert.rejects(center.decide(command,signal),/submitted/)
const k=list.items.find(i=>i.kind==='kyc')
await center.decide({operationId:randomUUID(),requestId:k.id,expectedVersion:0,sourceRevision:k.revision,
  outcome:'rejected',reason:'Review requires follow-up'},signal)
assert.deepEqual(await snapshot(),before)
const after=await make().list({},signal)
assert.deepEqual(after.summary,{pending:1,approved:1,rejected:1,followup:1,sourcePending:3})
assert.equal((await center.history(signal)).length,2)
assert.equal((await approvalsOnly.history(signal)).length,0)
assert.equal((await center.list({kind:'account',status:'pending'},signal)).total,1)
assert.equal(await center.get('withdrawal~foreign',signal),null)
const rule={operationId:randomUUID(),id:'promotions',expectedVersion:0,required:false,approver:'SUPER_ADMIN',reason:'Preview review'}
await assert.rejects(center.configure({...rule,id:'withdrawals'},signal),/protected/)
await assert.rejects(center.configure({...rule,approver:'ADMIN'},signal),/Invalid/)
await center.configure(rule,signal)
await assert.rejects(center.configure({...rule,operationId:randomUUID(),required:true},signal),/changed/)
assert.equal((await center.rules(signal)).rules.find(r=>r.id==='promotions').required,false)
assert.equal((await center.rules(signal)).history.length,1)
assert.equal((await center.rules(signal)).rules.find(r=>r.id==='withdrawals').required,true)
const raw=records.get(approvalStoreKey)
records.set(approvalStoreKey,'{bad')
await assert.rejects(center.list({},signal),/invalid/)
records.set(approvalStoreKey,raw)
const broken=make(session,services,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}}))
await assert.rejects(broken.configure(rule,signal),/save/)
for(let n=0;n<11;n++) await services.accounts.creation.submit(owner,{kind:'live',typeId:type.id,platform:'MT5',
  currency:'USD',leverage:type.maxLeverage,virtualBalanceMinor:null},randomUUID(),signal)
const p1=await center.list({size:10,page:1},signal),p2=await center.list({size:10,page:2},signal)
assert.equal(p1.pages,2)
assert.equal(new Set([...p1.items,...p2.items].map(i=>i.id)).size,p1.total)
assert.equal((await center.list({search:'no-match'},signal)).total,0)
assert.deepEqual(await snapshot().then(s=>s.financial),before.financial)
console.log('PASS approval authorization, sources, decisions, rules, persistence and financial invariants')
