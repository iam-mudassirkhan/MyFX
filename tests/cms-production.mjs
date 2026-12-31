import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire, registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(ctx.parentURL?.includes('/src/') && id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {updateCms,cmsKey}=await import('../src/content/cmsStore.ts')
const {baseline}=await import('../src/content/cmsCatalog.ts')
const session={kind:'demo',role:'SUPER_ADMIN',user:{id:'demo-super_admin'},
  permissions:['platform:view','cms:view','cms:edit','cms:review','cms:publish']}
const storage=()=>window.localStorage
let revision=0
for(const action of ['create','save','request','approve','publish']) {
  const extra=action==='save'?{fields:{...baseline('about'),description:'Local override must stay hidden.'}}:
    action==='publish'?{confirmed:true}:{}
  const p=await updateCms({page:'about',action,expectedRevision:revision++,operationId:randomUUID(),...extra},session,storage)
  assert.equal(p.revision,revision)
}
const raw=records.get(cmsKey)
delete globalThis.window
const {chromium}=createRequire(new URL('../.tools/package.json',import.meta.url))('playwright-core')
const browser=await chromium.launch({channel:'chrome'})
try {
  const context=await browser.newContext()
  await context.addInitScript(([key,value])=>localStorage.setItem(key,value),[cmsKey,raw])
  const p=await context.newPage(),base=process.argv[2]??'http://127.0.0.1:4277'
  await p.goto(base+'/company/about-us')
  await p.getByText('Discover our approach to global markets.').first().waitFor()
  assert.equal(await p.getByText('Local override must stay hidden.').count(),0)
  await p.goto(base+'/super-admin/cms/preview/about')
  await p.waitForURL('**/sign-in')
  await p.getByLabel('Email address').fill('superadmin@foxnance.com')
  await p.getByLabel('Password',{exact:true}).fill('123456')
  await p.getByRole('button',{name:'Log in',exact:true}).click()
  await p.getByText(/Login is not connected yet/).waitFor()
  console.log('CMS standard production protection PASS')
} finally {await browser.close()}
