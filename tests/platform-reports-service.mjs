import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:services}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const {createFinancialOversight}=await import('../src/dashboard/super-admin/financialOversight.ts')
const {createKycManagement}=await import('../src/dashboard/super-admin/kycManagement.ts')
const {createPartnerManagement}=await import('../src/dashboard/super-admin/partnerManagement.ts')
const {createPromotionManagement}=await import('../src/dashboard/super-admin/promotionManagement.ts')
const {createPlatformReports,platformTypes,validatePlatformQuery}=await import('../src/dashboard/super-admin/platformReports.ts')
const {csvReport}=await import('../src/dashboard/reports/export.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const permissions=['platform:view','clients:view','clients:export','deposits:view','withdrawals:view','trading-accounts:view',
  'financial-oversight:view','financial-oversight:history:view','financial-oversight:export','kyc:view','kyc:history:view',
  'partners:view','promotions:view','promotions:participations:view','approvals:view','reports:view','reports:generate',
  'reports:export','reports:history:view']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal
function make(s=session,storage=()=>window.localStorage) {
  const directory=createClientDirectory(s,services),approvals=createApprovalCenter(s,services,directory)
  return createPlatformReports(s,{directory,approvals,financial:createFinancialOversight(s,services,directory,approvals),
    kyc:createKycManagement(s,services,directory,approvals),partners:createPartnerManagement(s,services),
    promotions:createPromotionManagement(s,services)},storage)
}
const q={type:'transactions',from:'2025-01-01',to:'2026-12-31'}
// The supported range is at most 366 UTC days.
assert.throws(()=>validatePlatformQuery(q))
q.from='2026-01-01'
assert.throws(()=>validatePlatformQuery({...q,from:'2026-02-30'}))
assert.throws(()=>validatePlatformQuery({...q,from:'2027-01-01'}))
assert.throws(()=>validatePlatformQuery({...q,type:'unknown'}))
assert.throws(()=>validatePlatformQuery({...q,notes:'private'}))
assert.throws(()=>validatePlatformQuery({...q,currency:'EUR'}))
assert.throws(()=>validatePlatformQuery({...q,status:'made_up'}))
assert.throws(()=>validatePlatformQuery({...q,type:'account-statement'}))
assert.equal(validatePlatformQuery({...q,from:'2026-12-31'}).end,Date.UTC(2027,0,1))
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN'])
  await assert.rejects(make({...session,role}).generate(q,randomUUID(),signal),/access/)
for(const p of ['reports:view','reports:generate','financial-oversight:history:view'])
  await assert.rejects(make({...session,permissions:permissions.filter(x=>x!==p)}).generate(q,randomUUID(),signal),/access/)
assert.equal(hasPermission(session,'reports:unknown'),false)
await assert.rejects(make({...session,user:{id:'foreign'}}).history(signal),/access/)
const service=make()
const financialBefore=await services.history.list('demo-client',{},signal)
const accountsBefore=await services.accounts.list('demo-client',signal)
const ids=new Set()
for(const type of platformTypes) {
  const query={...q,type,...(type==='account-statement'?{account:accountsBefore.items[0].reference}:{})}
  const id=randomUUID(),snapshot=await service.generate(query,id,signal)
  assert.equal(snapshot.type,type)
  assert.ok(snapshot.columns.length)
  assert.ok(snapshot.rows.every(r=>r.length===snapshot.columns.length))
  assert.deepEqual(await service.snapshot(snapshot.reference,signal),snapshot)
  assert.deepEqual(await service.exportSnapshot(snapshot.reference,signal),snapshot)
  assert.ok(csvReport(snapshot).startsWith('\uFEFF'))
  ids.add(id)
  await assert.rejects(service.generate(query,id,signal),/already/)
}
assert.equal((await service.history(signal)).length,ids.size)
assert.equal((await make().history(signal)).length,ids.size)
assert.equal(await make().snapshot('FXR-'+randomUUID(),signal),null)
await assert.rejects(service.generate({...q,account:'foreign'},randomUUID(),signal),/unavailable/)
await assert.rejects(service.generate({...q,client:'foreign'},randomUUID(),signal),/unavailable/)
const empty=await service.generate({...q,from:'2000-01-01',to:'2000-01-02'},randomUUID(),signal)
assert.equal(empty.rows.length,0)
const original=await service.exportSnapshot(empty.reference,signal)
original.rows.push(['tampered'])
assert.equal((await service.snapshot(empty.reference,signal)).rows.length,0)
const restricted=make({...session,permissions:permissions.filter(p=>p!=='reports:export')})
const noExport=await restricted.generate(q,randomUUID(),signal)
await assert.rejects(restricted.exportSnapshot(noExport.reference,signal),/access/)
await assert.rejects(make(()=>({})).history(signal))
const failing=make(session,()=>({getItem:()=>null,setItem:()=>{throw Error('full')}}))
await assert.rejects(failing.generate(q,randomUUID(),signal),/could not save/)
const saved=records.get('foxnance.demo-platform-reports.v1')
records.set('foxnance.demo-platform-reports.v1','{"schema":1,"entries":[{}]}')
await assert.rejects(service.history(signal))
records.set('foxnance.demo-platform-reports.v1',saved)
assert.deepEqual(await services.history.list('demo-client',{},signal),financialBefore)
assert.deepEqual(await services.accounts.list('demo-client',signal),accountsBefore)
// Shared client submissions appear in a newly generated snapshot without settlement.
records.set('foxnance.demo-kyc.v1.demo-client',JSON.stringify({
  version:1,ownerId:'demo-client',status:'approved',draft:null,requests:[]
}))
const deposit=await services.deposits.submit('demo-client',{accountId:'live-start',methodId:'bank',amount:'100.25'},randomUUID(),signal)
const withdrawal=await services.withdrawals.submit('demo-client',{
  accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'20'
},randomUUID(),signal)
const today=new Date().toISOString().slice(0,10),period={from:today,to:today}
const beforeReview=structuredClone({
  history:await services.history.list('demo-client',{},signal),
  funds:await services.withdrawals.accounts('demo-client',signal),
  kyc:await services.verification.current('demo-client',signal)
})
const shared=make()
const deposits=await shared.generate({type:'deposits',...period,status:'pending'},randomUUID(),signal)
assert.ok(deposits.rows.some(r=>r[0]===deposit.id))
const withdrawals=await shared.generate({type:'withdrawals',...period,status:'pending_review'},randomUUID(),signal)
assert.ok(withdrawals.rows.some(r=>r[0]===withdrawal.id))
const held=await shared.generate({type:'reservations',...period,status:'held'},randomUUID(),signal)
assert.ok(held.rows.some(r=>r[0]===withdrawal.id))
const overview=await shared.dashboard(today,today,signal)
assert.equal(overview.financial.deposits.minor,0)
assert.equal(overview.financial.withdrawals.minor,0)
assert.deepEqual({
  history:await services.history.list('demo-client',{},signal),
  funds:await services.withdrawals.accounts('demo-client',signal),
  kyc:await services.verification.current('demo-client',signal)
},beforeReview)
console.log('Platform reports service PASS')
