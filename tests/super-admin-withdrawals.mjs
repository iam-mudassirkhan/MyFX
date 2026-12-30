import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { mkdirSync, existsSync } from 'node:fs'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(ctx.parentURL?.includes('/src/') && id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:services}=await import('../src/dashboard/demoServices.ts')
const {MockFinancialRepository}=await import('../src/dashboard/mockFinancialRepository.ts')
const {createMockWithdrawalOperations}=await import('../src/dashboard/mockWithdrawals.ts')
const signal=new AbortController().signal,owner='demo-client'
records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
const draft={accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100.25'}
const completed=await services.withdrawals.submit(owner,draft,randomUUID(),signal)
const reconcile=await services.withdrawals.submit(owner,draft,randomUUID(),signal)
const ops=createMockWithdrawalOperations(new MockFinancialRepository(()=>window.localStorage,()=>{}))
for(const r of [completed,reconcile]) {
  await ops.review.decide({id:'fixture-reviewer',permissions:['finance:review-withdrawal']},owner,r.id,{status:'approved'})
  const executor={id:'fixture-executor',permissions:['finance:execute-payout']}
  await ops.payouts.record(executor,owner,r.id,{status:'processing',attemptId:r.id})
  await ops.payouts.record(executor,owner,r.id,{status:r===completed?'completed':'reconciliation_required',attemptId:r.id})
}
const fixture=[...records]
delete globalThis.window
const req=createRequire(new URL('../.tools/package.json',import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.tools/browsers')
const {chromium,firefox,webkit}=req('playwright-core'),{AxeBuilder}=req('@axe-core/playwright')
const base=process.argv[2]??'http://127.0.0.1:4250',name=process.argv[3]??'chrome'
const engine=name==='firefox'?firefox:name==='webkit'?webkit:chromium
if(engine!==chromium && !existsSync(engine.executablePath())) {console.log('BLOCKED '+name+' browser not installed');process.exit(0)}
const browser=await engine.launch(engine===chromium?{channel:name}:{})
const out='.tools/qa/super-admin-withdrawals'
mkdirSync(out,{recursive:true})
const shot=async(p,n)=>{if(name==='chrome') await p.screenshot({path:out+'/'+n+'.png',fullPage:true})}
const button=(p,n)=>p.getByRole('button',{name:n,exact:true})
async function login(p,role) {
  p.setDefaultTimeout(30000)
  await p.goto(base+'/sign-in')
  await p.getByLabel('Email address').fill(role+'@foxnance.com')
  await p.getByLabel('Password',{exact:true}).fill('123456')
  await button(p,'Log in').click()
  await p.waitForURL('**/'+(role==='superadmin'?'super-admin':role)+'/dashboard')
}
const root=base+'/super-admin/withdrawals'
try {
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  await context.route('https://**/*',r=>r.abort())
  const admin=await context.newPage(),client=await context.newPage()
  await login(admin,'superadmin');await admin.goto(root)
  await admin.getByRole('heading',{name:'No withdrawal requests yet'}).waitFor();await shot(admin,'empty')
  await login(client,'client')
  await client.evaluate(()=>localStorage.setItem('foxnance.demo-kyc.v1.demo-client',
    JSON.stringify({version:1,ownerId:'demo-client',status:'approved',draft:null,requests:[]})))
  async function withdraw(amount) {
    await client.goto(base+'/client/funds/withdraw?accountId=live-start')
    await client.getByLabel('Sample payout destination').selectOption('sample-bank-1')
    await client.getByLabel('Withdrawal amount (USD)').fill(amount)
    await button(client,'Continue to Review').click()
    await client.getByLabel(/I understand this is a simulated request/).check()
    await button(client,'Confirm Withdrawal Request').click()
    await client.getByRole('heading',{name:'Pending Review',exact:true}).waitFor()
    return client.evaluate(()=>JSON.parse(localStorage.getItem('foxnance.demo-financial.v1.demo-client')).withdrawals.at(-1).id)
  }
  const id=await withdraw('100.25')
  const financial=await client.evaluate(()=>localStorage.getItem('foxnance.demo-financial.v1.demo-client'))
  await admin.getByText('1 request found',{exact:true}).waitFor();await shot(admin,'directory-desktop')
  for(const width of [320,360,375,390,412,430,600,768,820,821,822,1024,1280,1366,1440,1536,1920]) {
    await admin.setViewportSize({width,height:900})
    assert.ok(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
    if(width===390) await shot(admin,'directory-mobile')
  }
  await admin.setViewportSize({width:1440,height:900})
  const audit=await new AxeBuilder({page:admin}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  assert.deepEqual(audit.violations.map(v=>[v.id,v.nodes[0].target]),[])
  await button(admin,'Filters').click();await shot(admin,'filters')
  await admin.getByRole('dialog').getByLabel('Reservation state').selectOption('consumed')
  await button(admin.getByRole('dialog'),'Apply filters').click()
  await admin.getByRole('heading',{name:'No matching withdrawals'}).waitFor()
  await button(admin,'Clear filters').click()
  await admin.getByLabel('Search withdrawals').fill('MT5-784564')
  await admin.getByText('1 request found',{exact:true}).waitFor()
  await button(admin,'Clear search').click()
  await admin.getByRole('link',{name:'View withdrawal '+id}).click()
  await admin.getByRole('heading',{name:id}).waitFor();const detail=admin.url()
  await admin.goBack()
  await admin.getByLabel('Search withdrawals').waitFor()
  await admin.getByRole('link',{name:'View withdrawal '+id}).click()
  await admin.getByRole('heading',{name:id}).waitFor()
  await shot(admin,'pending-details')
  await admin.getByRole('tab',{name:'Amount Breakdown'}).click();await shot(admin,'amounts')
  await admin.getByRole('tab',{name:'Reservation Details'}).click()
  await admin.getByText('Account available funds',{exact:true}).waitFor();await shot(admin,'reservation')
  await admin.getByRole('tab',{name:'Lifecycle Timeline'}).click()
  await admin.getByText('Pending Review',{exact:true}).first().waitFor();await shot(admin,'timeline')
  await admin.getByRole('tab',{name:'Administrative Review'}).click()
  await button(admin,'Reject review').click()
  let dialog=admin.getByRole('dialog')
  assert.ok(await button(dialog,'Confirm decision').isDisabled())
  await dialog.getByLabel('Required rejection reason').fill('Sample review mismatch')
  if(name==='chrome') {
    const modalAudit=await new AxeBuilder({page:admin}).include('dialog[open]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    assert.deepEqual(modalAudit.violations.map(v=>[v.id,v.nodes[0].target]),[])
    await admin.setViewportSize({width:320,height:480})
    assert.ok(await dialog.evaluate(e=>e.getBoundingClientRect().width<=innerWidth && e.getBoundingClientRect().height<=innerHeight))
    await admin.setViewportSize({width:1440,height:900})
  }
  await shot(admin,'rejection');await admin.keyboard.press('Escape')
  assert.ok(await button(admin,'Reject review').evaluate(e=>e===document.activeElement))
  await button(admin,'Approve for follow-up').click();await shot(admin,'confirmation')
  await button(admin.getByRole('dialog'),'Confirm decision').click()
  await button(admin,'Done').click()
  await admin.getByText('Approved for follow-up',{exact:true}).first().waitFor()
  await admin.locator('.sc-record').getByText('Approved for follow-up',{exact:true}).waitFor()
  await shot(admin,'review-history')
  await admin.getByRole('tab',{name:'Overview'}).click()
  await admin.getByRole('link',{name:'Open Approval Center'}).click()
  await admin.getByRole('heading',{name:'Request details'}).waitFor()
  await admin.getByText('Approved for follow-up',{exact:true}).first().waitFor()
  await admin.goBack();await admin.reload();await admin.getByRole('heading',{name:id}).waitFor()
  await client.reload();await client.getByRole('heading',{name:'Pending Review',exact:true}).waitFor()
  assert.equal(await client.evaluate(()=>localStorage.getItem('foxnance.demo-financial.v1.demo-client')),financial)
  const second=await withdraw('10')
  await admin.goto(base+'/super-admin/withdrawals/'+second)
  await admin.getByRole('tab',{name:'Administrative Review'}).click()
  await button(admin,'Reject review').click();dialog=admin.getByRole('dialog')
  await dialog.getByLabel('Required rejection reason').fill('Stale review test')
  await button(client,'Cancel withdrawal').click();await button(client,'Confirm cancellation').click()
  await client.getByRole('heading',{name:'Cancelled',exact:true}).waitFor()
  await button(dialog,'Confirm decision').click()
  await dialog.getByRole('alert').waitFor();await button(dialog,'Cancel').click()
  await admin.getByText('Cancelled',{exact:true}).first().waitFor()
  await admin.goto(root+'/unknown');await admin.getByRole('heading',{name:'Withdrawal unavailable'}).waitFor()
  for(const role of ['client','admin','sales']) {
    const denied=await context.newPage();await login(denied,role);await denied.goto(root)
    await denied.getByRole('heading',{name:'Access denied'}).waitFor();await denied.close()
  }
  const sampleContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  const sample=await sampleContext.newPage();await sample.goto(base+'/sign-in')
  await sample.evaluate(entries=>{for(const [k,v] of entries) localStorage.setItem(k,v)},fixture)
  await login(sample,'superadmin');await sample.goto(root)
  for(const [r,status] of [[completed,'Completed'],[reconcile,'Reconciliation Required']]) {
    await sample.goto(root+'/'+r.id);await sample.getByRole('heading',{name:r.id}).waitFor()
    await sample.getByText(status,{exact:true}).first().waitFor()
    const before=await sample.evaluate(()=>localStorage.getItem('foxnance.demo-financial.v1.demo-client'))
    await sample.getByRole('tab',{name:'Reservation Details'}).click()
    await sample.getByText('Withdrawal reservation',{exact:true}).waitFor()
    if(r===reconcile) await shot(sample,'reconciliation')
    assert.equal(await sample.evaluate(()=>localStorage.getItem('foxnance.demo-financial.v1.demo-client')),before)
  }
  await sampleContext.close()
  if(name==='chrome') {
    const mobile=await browser.newContext({viewport:{width:390,height:700},hasTouch:true,reducedMotion:'reduce',storageState:await context.storageState()})
    const touch=await mobile.newPage();await login(touch,'superadmin');await touch.goto(root)
    await button(touch,'Filters').tap();await button(touch.getByRole('dialog'),'Apply filters').tap()
    await touch.getByRole('link',{name:'View withdrawal '+id}).tap()
    await touch.getByRole('tab',{name:'Reservation Details'}).tap()
    assert.ok(await touch.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    await mobile.close()
  }
  await context.close()
  console.log('PASS withdrawal management '+name+' workflow, synchronization, financial isolation and accessibility')
} finally {await browser.close()}
