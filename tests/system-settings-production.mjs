import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { randomUUID } from 'node:crypto'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(ctx.parentURL?.includes('/src/') && id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {createSystemSettings,settingsKey}=await import('../src/dashboard/super-admin/systemSettings.ts')
const session={kind:'demo',role:'SUPER_ADMIN',user:{id:'demo-super_admin'},
  permissions:['platform:view','system-settings:view','system-settings:edit']}
await createSystemSettings(session,()=>window.localStorage).save({category:'general',values:{directorySize:50},
  expectedVersion:0,operation:randomUUID(),confirmed:true,reason:'Production isolation test',action:'save'},new AbortController().signal)
const raw=records.get(settingsKey)
delete globalThis.window
const {chromium}=createRequire(new URL('../.tools/package.json',import.meta.url))('playwright-core')
const browser=await chromium.launch({channel:'chrome'})
try {
  const context=await browser.newContext()
  await context.addInitScript(([key,value])=>{
    localStorage.setItem(key,value);sessionStorage.setItem('foxnance.dashboard-demo.v1','SUPER_ADMIN')
  },[settingsKey,raw])
  const p=await context.newPage(),base=process.argv[2]??'http://127.0.0.1:4277'
  await p.goto(base+'/super-admin/settings')
  await p.waitForURL('**/sign-in')
  assert.equal(await p.getByRole('heading',{name:'System Settings',exact:true}).count(),0)
  await p.getByLabel('Email address').fill('superadmin@foxnance.com')
  await p.getByLabel('Password',{exact:true}).fill('123456')
  await p.getByRole('button',{name:'Log in',exact:true}).click()
  await p.getByText(/Login is not connected yet/).waitFor()
  console.log('System settings standard production protection PASS')
} finally {await browser.close()}
