import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {createSystemSettings,settingsKey,settingsPreferences}=await import('../src/dashboard/super-admin/systemSettings.ts')
const {defaultSettings,validateSettings,categoryIds,settingIds,adminDate}=await import('../src/dashboard/super-admin/settingsCatalog.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const session={kind:'demo',role:'SUPER_ADMIN',user:{id:'demo-super_admin'},
  permissions:['platform:view','system-settings:view','system-settings:edit','system-settings:history:view']}
const storage=()=>window.localStorage,signal=new AbortController().signal,service=createSystemSettings(session,storage)
const command=(extra={})=>({category:'general',values:{directorySize:25},expectedVersion:0,
  operation:randomUUID(),confirmed:true,reason:'Set directory default',action:'save',...extra})
assert.equal(categoryIds.length,7)
assert.equal(settingIds.length,6)
assert.deepEqual((await service.overview(signal)).values,defaultSettings())
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  const denied=createSystemSettings({...session,role},storage)
  await assert.rejects(denied.overview(signal),/access/)
  await assert.rejects(denied.save(command(),signal),/access/)
  await assert.rejects(denied.history({},signal),/access/)
}
for(const p of session.permissions) {
  const denied=createSystemSettings({...session,permissions:session.permissions.filter(x=>x!==p)},storage)
  if(p==='system-settings:history:view') await assert.rejects(denied.history({},signal),/access/)
  else await assert.rejects(denied.save(command(),signal),/access/)
}
assert.equal(hasPermission(session,'system-settings:unknown'),false)
await assert.rejects(service.category('financial',signal),/Financial/)
const financialReader=createSystemSettings({...session,permissions:[...session.permissions,'clients:view','deposits:view',
  'withdrawals:view','trading-accounts:view','financial-oversight:view']},storage)
assert.equal((await financialReader.category('financial',signal)).id,'financial')
assert.throws(()=>validateSettings('general',{directorySize:11}))
assert.throws(()=>validateSettings('general',{unknown:'x'}))
assert.throws(()=>validateSettings('security',{directorySize:25}))
await assert.rejects(service.save(command({confirmed:false}),signal),/Confirm/)
await assert.rejects(service.save(command({reason:'short'}),signal),/reason/)
const first=command()
await service.save(first,signal)
assert.equal(settingsPreferences(session,storage).directorySize,25)
await assert.rejects(service.save(first,signal),/already/)
await assert.rejects(service.save(command(),signal),/another tab/)
assert.equal((await service.history({},signal)).total,1)
const unrelated=['foxnance.demo-financial.v1.demo-client','foxnance.demo-kyc.v1.demo-client',
  'foxnance.demo-accounts.v1.demo-client','foxnance.demo-role-templates.v1','foxnance.demo-cms.v1',
  'foxnance.demo-client-workspace.v1.demo-client']
for(const key of unrelated) records.set(key,'preserve '+key)
await service.save(command({action:'reset',expectedVersion:1,values:{directorySize:50}}),signal)
assert.equal(settingsPreferences(session,storage).directorySize,10)
for(const key of unrelated) assert.equal(records.get(key),'preserve '+key)
assert.equal((await service.history({category:'general'},signal)).items[0].action,'reset')
assert.equal(adminDate('2026-01-02',{timeZone:'America/New_York',dateFormat:'iso'}),'2026-01-02')
assert.equal(adminDate('2026-01-02T01:00:00Z',{timeZone:'America/New_York',dateFormat:'iso'}),'2026-01-01')
const failed=createSystemSettings(session,()=>({getItem:()=>null,setItem:()=>{throw Error('full')}}))
await assert.rejects(failed.save(command(),signal),/could not save/)
const raw=records.get(settingsKey)
records.set(settingsKey,'{broken')
await assert.rejects(service.overview(signal),/invalid/)
await assert.rejects(service.save(command(),signal),/invalid/)
assert.equal(records.get(settingsKey),'{broken')
assert.deepEqual(settingsPreferences({...session,role:'CLIENT'},storage),defaultSettings())
records.set(settingsKey,raw)
console.log('System settings service PASS')
