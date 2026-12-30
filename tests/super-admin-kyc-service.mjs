import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:s}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter,approvalStoreKey}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const {createKycManagement}=await import('../src/dashboard/super-admin/kycManagement.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const permissions=['platform:view','clients:view','kyc:view','kyc:review','kyc:history:view','approvals:view','approvals:review','approvals:history:view']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal,owner='demo-client',key='foxnance.demo-kyc.v1.'+owner
function make(user=session,services=s,storage=()=>window.localStorage) {
  const directory=createClientDirectory(user,services)
  const approvals=createApprovalCenter(user,services,directory,storage,()=>{})
  return {kyc:createKycManagement(user,services,directory,approvals),approvals}
}
const {kyc,approvals}=make()
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  await assert.rejects(make({...session,role}).kyc.listVerificationRequests({},signal),/access/)
  assert.equal(hasPermission({...session,role},'kyc:review'),false)
}
assert.equal(hasPermission(session,'kyc:unknown'),false)
await assert.rejects(make({...session,user:{id:'other'}}).kyc.listVerificationRequests({},signal),/access/)
await assert.rejects(make({...session,permissions:['platform:view','clients:view']}).kyc.listVerificationRequests({},signal),/access/)
assert.equal((await kyc.listVerificationRequests({},signal)).total,0)
const draft={profileId:'fictional-john',identity:'passport',identitySamples:[{sampleId:'sample-a',category:'passport',side:'single'}],
  address:'utility_bill',addressSample:{sampleId:'sample-b',category:'utility_bill',side:'single'},step:'review'}
records.set(key,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
await s.withdrawals.submit(owner,{accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'},randomUUID(),signal)
await s.transfers.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'50'},randomUUID(),signal)
const finance=records.get('foxnance.demo-financial.v1.'+owner)
records.delete(key)
await s.verification.saveDraft(owner,draft,signal)
assert.equal((await kyc.listVerificationRequests({},signal)).total,0)
const request=await s.verification.submit(owner,draft,randomUUID(),signal)
const list=await kyc.listVerificationRequests({},signal)
assert.deepEqual(list.summary,{total:1,pending:1,approved:0,information:0})
assert.equal((await kyc.listVerificationRequests({search:'John Doe',status:'pending_review'},signal)).total,1)
assert.equal((await kyc.listVerificationRequests({category:'passport',sort:'client',size:25},signal)).total,1)
assert.equal((await kyc.listVerificationRequests({search:'missing'},signal)).total,0)
assert.equal(await kyc.getVerificationRequest('unknown',signal),null)
const row=await kyc.getVerificationRequest(request.id,signal)
assert.equal(row.documents.length,2)
assert.ok(!/profileId|birthDate|postalCode|addressSample|fictional-john/.test(JSON.stringify(row)))
assert.equal(row.clientId,owner)
const foreign={...s,verification:{...s.verification,async current(id,sg) {
  const r=await s.verification.current(id,sg);return {...r,requests:r.requests.map(x=>({...x,ownerId:'foreign'}))}
}}}
assert.equal((await make(session,foreign).kyc.listVerificationRequests({},signal)).total,0)
const snapshot=async()=>structuredClone({kyc:await s.verification.current(owner,signal),eligibility:await s.verification.eligibility(owner,signal),
  accounts:await s.accounts.list(owner,signal),funds:await s.withdrawals.accounts(owner,signal),history:await s.history.list(owner,{},signal),
  finance:records.get('foxnance.demo-financial.v1.'+owner)})
const before=await snapshot()
assert.equal(before.finance,finance)
const command={requestId:row.id,operationId:randomUUID(),expectedVersion:row.review.version,sourceRevision:row.review.revision,
  outcome:'information_requested',reason:'Please provide the address sample',affectedStep:'address'}
await assert.rejects(kyc.submitSimulatedReview({...command,reason:' '},signal),/reason/)
await assert.rejects(kyc.submitSimulatedReview({...command,affectedStep:'unknown'},signal),/reason/)
await assert.rejects(kyc.submitSimulatedReview({...command,sourceRevision:'stale'},signal),/changed/)
await assert.rejects(kyc.submitSimulatedReview({...command,requestId:'unknown'},signal),/unavailable/)
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='kyc:review')}).kyc.submitSimulatedReview(command,signal),/access/)
const race=await Promise.allSettled([kyc.submitSimulatedReview(command,signal),kyc.submitSimulatedReview({...command,operationId:randomUUID()},signal)])
assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
await assert.rejects(kyc.submitSimulatedReview(command,signal),/unavailable|submitted/)
assert.equal((await approvals.get(row.review.id,signal)).reviewStatus,'information_requested')
const history=await kyc.getVerificationHistory(row.id,signal)
assert.equal(history.decisions.length,1)
assert.equal(history.decisions[0].affectedStep,'address')
assert.deepEqual(await snapshot(),before)
assert.equal((await make().kyc.getVerificationRequest(row.id,signal)).reviewStatus,'information_requested')
records.set(approvalStoreKey,'{bad')
await assert.rejects(kyc.listVerificationRequests({},signal),/invalid/)
records.delete(approvalStoreKey)
const broken=make(session,s,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}})).kyc
await assert.rejects(broken.submitSimulatedReview(command,signal),/save/)
for(const outcome of ['rejected','approved_for_followup']) {
  records.delete(approvalStoreKey)
  const input={...command,operationId:randomUUID(),outcome,affectedStep:undefined,reason:outcome==='rejected'?'Review sample mismatch':''}
  if(outcome==='rejected') await assert.rejects(kyc.submitSimulatedReview({...input,reason:''},signal),/reason/)
  await kyc.submitSimulatedReview(input,signal)
  assert.equal((await approvals.get(row.review.id,signal)).reviewStatus,outcome)
  assert.deepEqual(await snapshot(),before)
}
console.log('PASS KYC ownership, privacy, review validation, shared approval, persistence and financial invariants')
