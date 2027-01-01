import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {createActivityAudit,projectAudit,uniqueAudit,filterAudit,pageAudit}=await import('../src/dashboard/super-admin/activityAudit.ts')
const {createSystemSettings}=await import('../src/dashboard/super-admin/systemSettings.ts')
const {createAdministratorManagement}=await import('../src/dashboard/super-admin/administratorManagement.ts')
const {demoServices}=await import('../src/dashboard/demoServices.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const permissions=['platform:view','activity:view','activity:details:view','activity:export','system-settings:view',
  'system-settings:edit','system-settings:history:view','admins:view','admins:invite','admins:history:view']
const session={kind:'demo',role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal,settings=createSystemSettings(session),admins=createAdministratorManagement(session)
const deps={settings,admins}
const service=createActivityAudit(session,deps)
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  const denied=createActivityAudit({...session,role},deps)
  await assert.rejects(denied.list({},signal),/access/)
  await assert.rejects(denied.detail('x',signal),/access/)
  await assert.rejects(denied.exportCsv({},signal),/access/)
}
for(const p of ['platform:view','activity:view']) {
  await assert.rejects(createActivityAudit({...session,permissions:permissions.filter(x=>x!==p)},deps).snapshot(signal),/access/)
}
assert.equal(hasPermission(session,'activity:unknown'),false)
for(const p of ['activity:details:view','activity:export']) {
  const denied=createActivityAudit({...session,permissions:permissions.filter(x=>x!==p)},deps)
  await assert.rejects(p==='activity:export'?denied.exportCsv({},signal):denied.detail('x',signal),/access/)
}
assert.equal((await service.list({},signal)).total,0)
const financial=()=>JSON.stringify([...records].filter(([k])=>/financial|kyc|accounts/.test(k)))
const before=financial()
await settings.save({category:'general',values:{directorySize:25},expectedVersion:0,operation:randomUUID(),
  confirmed:true,reason:'Private reason for configuration',action:'save'},signal)
await admins.invite({operationId:randomUUID(),name:'Example Operator',email:'operator@example.com',template:'support',
  reason:'Private invitation reason'},signal)
const snap=await service.snapshot(signal)
assert.equal(snap.events.length,2)
assert.deepEqual(snap.unavailable,[])
assert.ok(snap.events.every(e=>e.actor==='Demo Super Admin' && e.role==='Super Admin'))
assert.ok(!JSON.stringify(snap).includes('Private'))
assert.ok(!JSON.stringify(snap).includes('operator@example.com'))
assert.equal((await service.detail(snap.events[0].id,signal)).id,snap.events[0].id)
assert.equal(await service.detail('unknown',signal),null)
assert.equal((await service.list({module:'settings'},signal)).total,1)
assert.equal((await service.list({search:'nonexistent'},signal)).total,0)
assert.equal((await service.list({direction:'asc',page:99,size:10},signal)).page,1)
const csv=await service.exportCsv({module:'administrators'},signal)
assert.ok(csv.includes('invite') && !csv.includes('Private') && !csv.includes('operator@example.com'))
await assert.rejects(service.exportCsv({search:'nonexistent'},signal),/No matching/)
const row=projectAudit('settings',{id:'same',at:'2026-01-01T00:00:00Z',actor:'foreign',action:'save'},'one',null)
const other=projectAudit('settings',{id:'same',at:row.at,action:'save'},'two',null)
assert.equal(row.actor,null)
assert.equal(uniqueAudit([row,row,other]).length,2)
assert.equal(projectAudit('settings',{id:'bad',at:'invalid',action:'save'},'one',null),null)
assert.deepEqual(filterAudit([other,row],{}).map(e=>e.id),[row.id,other.id])
assert.equal(pageAudit({events:Array.from({length:21},(_,i)=>({...row,id:String(i)})),modules:['settings'],unavailable:[]},{page:2}).items.length,10)
const {csvRows}=await import('../src/dashboard/reports/export.ts')
assert.ok(csvRows([['=SUM(A1)','  @cmd','a"b','line\nbreak']]).includes('"\'=SUM(A1)","\'  @cmd","a""b"'))
await service.list({},signal);await service.detail(row.id,signal);await service.exportCsv({},signal)
assert.equal(financial(),before)
assert.equal((await demoServices.verification.current('demo-client',signal)).requests.length,0)
const restricted=createActivityAudit({...session,permissions:['platform:view','activity:view']},deps)
assert.equal((await restricted.snapshot(signal)).events.length,0)
const aborted=new AbortController();aborted.abort()
await assert.rejects(service.snapshot(aborted.signal))
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const approvalSession={...session,permissions:[...permissions,'clients:view','withdrawals:view','withdrawals:history:view','withdrawals:review',
  'approvals:view','approvals:review','approvals:history:view']}
const directory=createClientDirectory(approvalSession,demoServices)
const approvals=createApprovalCenter(approvalSession,demoServices,directory)
records.set('foxnance.demo-kyc.v1.demo-client',JSON.stringify({version:1,ownerId:'demo-client',status:'approved',draft:null,requests:[]}))
const withdrawal=await demoServices.withdrawals.submit('demo-client',
  {accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'10'},randomUUID(),signal)
const request=await approvals.get('withdrawal~'+withdrawal.id,signal)
assert.ok(request)
const held=financial()
await approvals.decide({operationId:randomUUID(),requestId:request.id,expectedVersion:0,sourceRevision:request.revision,
  outcome:'approved_for_followup',reason:'Private review reason'},signal)
const combined=createActivityAudit(approvalSession,{...deps,approvals})
const decisions=await combined.list({module:'approvals'},signal)
assert.equal(decisions.total,1)
assert.equal(decisions.items[0].outcome,'approved')
assert.equal(financial(),held)
assert.ok(!(await combined.exportCsv({module:'approvals'},signal)).includes('Private review'))
console.log('Activity audit service PASS')
