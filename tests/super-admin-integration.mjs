import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const requireTool=createRequire(new URL('../.tools/package.json',import.meta.url))
const {chromium,firefox,webkit}=requireTool('playwright-core')
const {AxeBuilder}=requireTool('@axe-core/playwright')
const base=process.argv[2] ?? 'http://127.0.0.1:4295'
const engine=process.argv[3] ?? 'chrome'
const capture=process.env.CAPTURE_SCREENSHOTS==='1'
const browser=await (engine==='firefox'?firefox:engine==='webkit'?webkit:chromium)
  .launch(['chrome','msedge'].includes(engine)?{channel:engine}:{})
const output='.tools/qa/final-integration/screenshots/'+engine
mkdirSync(output,{recursive:true})
const routes=[
  ['dashboard','Welcome, Super Admin'],['users','Users & Clients'],['admins','Admin Management'],
  ['sales','Sales Team'],['roles','Roles & Permissions'],['approvals','Approval Center'],
  ['trading-accounts','Trading Accounts'],['kyc','KYC / Verification'],['deposits','Deposits'],
  ['withdrawals','Withdrawals'],['financial-oversight','Financial Oversight'],['partners','IB & Partners'],
  ['promotions','Promotions Management'],['reports','Reports & Analytics'],['cms','CMS / Website Content'],
  ['settings','System Settings'],['activity','Activity Logs'],['notifications','Notifications Center'],
]
try {
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  await context.route('https://**/*',r=>r.abort())
  const page=await context.newPage()
  page.setDefaultTimeout(20000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'/super-admin/dashboard',{waitUntil:'domcontentloaded'})
  await page.getByLabel('Email address').fill('superadmin@foxnance.com')
  await page.getByLabel('Password',{exact:true}).fill('123456')
  await page.getByRole('button',{name:'Log in',exact:true}).click()
  await page.getByRole('heading',{name:'Welcome, Super Admin',exact:true}).waitFor()
  assert.equal(await page.locator('.portal-nav-link').count(),18)
  if(engine!=='webkit') {
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    assert.deepEqual(axe.violations.map(v=>v.id),[])
  }
  for(const [path,title] of routes) {
    const start=performance.now()
    await page.goto(base+'/super-admin/'+path,{waitUntil:'domcontentloaded'})
    await page.getByRole('heading',{name:title,exact:true}).first().waitFor()
    if(path==='dashboard') await page.locator('.sa-board').waitFor()
    assert.equal(await page.locator('.portal-nav-link[aria-current="page"]').count(),1,path)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,path+' desktop overflow')
    if(capture) await page.screenshot({path:output+'/'+path+'-desktop.png',fullPage:true})
    console.log(path,Math.round(performance.now()-start)+'ms'+(capture?' including screenshot':''))
  }
  await page.setViewportSize({width:1440,height:850})
  await page.goto(base+'/super-admin/dashboard',{waitUntil:'domcontentloaded'})
  await page.locator('.sa-board').waitFor()
  for(const width of [320,360,390,430,768,820,821,822,1024,1280,1366,1440,1920]) {
    await page.setViewportSize({width,height:850})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'dashboard overflow at '+width)
    if(capture && [390,820].includes(width)) await page.screenshot({path:output+'/dashboard-'+width+'.png',fullPage:true})
  }
  for(const [path,title] of [routes[1],routes[17]]) {
    await page.goto(base+'/super-admin/'+path,{waitUntil:'domcontentloaded'})
    await page.getByRole('heading',{name:title,exact:true}).first().waitFor()
    for(const width of [320,390,820,821,822,1440]) {
      await page.setViewportSize({width,height:850})
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,path+' overflow at '+width)
    }
  }
  await page.setViewportSize({width:1440,height:900})
  await page.goto(base+'/super-admin/dashboard')
  await page.locator('.sa-board').waitFor()
  const search=page.getByLabel('Search platform')
  await search.fill('MT5-784563')
  const account=page.locator('.sa-results a').filter({hasText:'MT5-784563'}).filter({has:page.locator('small',{hasText:'accounts'})})
  await account.waitFor()
  assert.equal(await account.getAttribute('href'),'/super-admin/trading-accounts/live-prime')
  await account.click()
  await page.getByRole('heading',{name:'MT5-784563',exact:true}).waitFor()
  await page.reload()
  await page.getByRole('heading',{name:'MT5-784563',exact:true}).waitFor()
  await page.goBack()
  await search.waitFor()
  await search.fill('superadmin@foxnance.com')
  await page.locator('.sa-results a').filter({hasText:'admins'}).first().waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.sa-results').count(),0)
  assert.deepEqual(errors,[])
  await context.close()
  console.log(engine,'integrated routes, responsive widths, search and navigation passed',
    engine==='webkit'?'axe NOT RUN after WebKit scan failure':'axe passed')
} finally {await browser.close()}
