import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({ resolve(id,ctx,next){
  if(id.startsWith('.')&&!/\.\w+$/.test(id))return next(id+'.ts',ctx)
  return next(id,ctx)
}})
const {funding,periodFor,simulatedAnalytics,boundaries} = await import('../src/dashboard/super-admin/analytics.ts')
const {summarize,previewPolicy} = await import('../src/dashboard/super-admin/policy.ts')
const {createPlatformService} = await import('../src/dashboard/super-admin/service.ts')
installDemoBrowserStorage()
const {demoServices} = await import('../src/dashboard/demoServices.ts')
const {hasPermission} = await import('../src/dashboard/permissions.ts')
const signal = new AbortController().signal
const session = {role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions:['platform:view','clients:view','deposits:view',
  'withdrawals:view','trading-accounts:view','financial-oversight:view','financial-oversight:history:view']}
const service = createPlatformService(session,demoServices)
const period = periodFor('1M',Date.parse('2025-01-30T23:59:59Z'))
const data = await service.overview(period,signal)
assert.equal(data.fundingAvailable,true)
assert.equal(data.deposits.value.minor,0) // legacy samples have no verified completion or ledger coverage
assert.equal(data.withdrawals.value.minor,0)
assert.equal((await createPlatformService({...session,permissions:['platform:view','clients:view']},demoServices)
  .overview(period,signal)).fundingAvailable,false)
assert.equal(data.recent.items.length,3)
assert.equal(data.active,2)
assert.equal(data.approvals.length,0)
assert.equal(data.reserved.minor,0)
assert.deepEqual(await service.overview(period,signal),data)
assert.equal((await service.search('DEMO-OTHER',signal)).items.length,0)
assert.ok((await service.search('MT5-784563',signal)).items.some(r=>r.id==='live-prime'))
assert.ok((await service.search('MT5-784563',signal)).items.some(r=>r.id==='demo-client' && r.module==='users'))
assert.equal((await service.search('tx-001',signal)).items.length,1)
assert.equal((await service.search('MT5-784563',signal)).items.find(r=>r.module==='accounts').href,
  '/super-admin/trading-accounts/live-prime')
assert.equal((await service.search('tx-001',signal)).items[0].href,'/super-admin/financial-oversight/tx-001')
// A platform-only session must not read or reveal client, account or financial records.
const denied=()=>{throw new Error('Unauthorized source was accessed')}
const restricted=createPlatformService({...session,permissions:['platform:view']},{
  ...demoServices,workspace:{...demoServices.workspace,profile:{...demoServices.workspace.profile,get:denied}},
  accounts:{...demoServices.accounts,list:denied},history:{...demoServices.history,list:denied},
  withdrawals:{...demoServices.withdrawals,accounts:denied},
})
const restrictedOverview=await restricted.overview(period,signal)
assert.equal(restrictedOverview.clients,null)
assert.equal(restrictedOverview.active,null)
assert.equal(restrictedOverview.reserved,null)
assert.equal(restrictedOverview.recent.items.length,0)
assert.deepEqual((await restricted.search('MT5-784563',signal)).items,[])
assert.equal(hasPermission({...session,permissions:['other']},'other'),false)
for(const role of ['ADMIN','SALES_AGENT','CLIENT']) await assert.rejects(createPlatformService({...session,role},demoServices).overview(period,signal))
assert.equal(summarize('SALES_AGENT',['users']),'Limited')
assert.equal(summarize('SALES_AGENT',['deposits','withdrawals']),'None')
assert.equal(summarize('ADMIN',['users']),'Full')
assert.equal(summarize('SUPER_ADMIN',['unknown']),'None')
assert.equal(previewPolicy.rules.length,5)
assert.ok(previewPolicy.rules.every(r=>r.required && r.approver==='Super Admin'))
const item = {amount:{minor:121,currency:'USD'},type:'deposit',updatedAt:period.from,status:'completed'}
const entries = [item,{...item,status:'pending'},{...item,type:'withdrawal',status:'pending_review'},
  {...item,type:'transfer'},{...item,updatedAt:'2024-12-31'},{...item,updatedAt:'2025-01-31'}]
assert.deepEqual(funding(entries,period).deposits,{value:item.amount,change:0})
assert.equal(funding(entries,period).withdrawals.value.minor,0)
assert.equal(funding([],period).deposits.change,null)
assert.throws(()=>funding([{...item,amount:{minor:1,currency:'EUR'}}],period))
assert.throws(()=>funding([item,{...item,amount:{minor:Number.MAX_SAFE_INTEGER,currency:'USD'}}],period))
assert.throws(()=>boundaries({from:period.to,to:period.from}))
assert.equal(simulatedAnalytics(periodFor('1D')).sessions.length,24)
assert.equal(simulatedAnalytics(periodFor('1Y')).sessions.length,42)
console.log('Platform reads, ownership, periods, trends, permissions, approvals, precision and settlement filters passed')
