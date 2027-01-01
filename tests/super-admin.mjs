import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const req = createRequire(new URL('../.tools/package.json',import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const { chromium, firefox, webkit } = req('playwright-core')
const {AxeBuilder} = req('@axe-core/playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:5232'
const out = '.tools/qa/super-admin'
mkdirSync(out,{recursive:true})
const engine = process.argv[3] ?? 'chrome'
const browser = await (engine==='firefox'?firefox:engine==='webkit'?webkit:chromium).launch(['chrome','msedge'].includes(engine)?{channel:engine}:{})
async function login(page,user='superadmin') {
  await page.goto(base+'/sign-in',{waitUntil:'domcontentloaded'})
  await page.getByLabel('Email address').fill(user+'@foxnance.com')
  await page.getByLabel('Password',{exact:true}).fill('123456')
  await page.getByRole('button',{name:'Log in',exact:true}).click()
  await page.waitForURL('**/'+(user==='superadmin'?'super-admin':user)+'/dashboard')
}
try {
  const context = await browser.newContext({viewport:{width:1440,height:970},reducedMotion:'reduce'})
  await context.route('https://**/*',r=>r.abort())
  const page=await context.newPage()
  page.setDefaultTimeout(16000)
  const failures=[]
  page.on('pageerror',e=>{console.error(e);failures.push(e.message)})
  page.on('response',r=>{if(r.url().startsWith(base) && r.status()>=400) failures.push(r.url())})
  await login(page)
  await page.locator('.sa-board').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.locator('.sa-kpi').count(),6)
  assert.equal(await page.locator('.sa-panel').count(),11)
  assert.equal(await page.locator('.sa-access [role=checkbox]').count(),90)
  assert.equal(await page.locator('.sa-locks [role=switch][aria-readonly=true]').count(),6)
  assert.equal(await page.getByRole('switch',{name:'Deposit review approval preview'}).getAttribute('aria-checked'),'true')
  assert.equal(await page.locator('.sa-quick a').count(),6)
  assert.equal(await page.locator('.sa .portal-sidebar .portal-nav-link > svg:first-child').count(),18)
  assert.equal(await page.locator('.sa img').evaluateAll(images=>images.every(i=>i.complete && i.naturalWidth>0)),true)
  const widths=engine==='chrome'?[1440,1920,1366,1280,768,390,320,360,375,412,430,535,536,600,720,780,781,820,900,901,1024,1160,1300,1320,1340,1480,1500,1536,1600]:[1440,768,390]
  for(const width of widths){
    await page.setViewportSize({width,height:width<600?844:width<=1366?850:970})
    const issues=await page.evaluate(()=>Array.from(document.querySelectorAll('html,.sa-kpi,.sa-kpi strong,.sa-panel,.sa-heading,.sa-welcome,.portal-header')).filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]))
    if(issues.length) failures.push([width,issues])
    if(engine==='chrome' && [1440,1920,1366,1280,768,390,320,1024].includes(width)){
      await page.screenshot({path:out+'/overview-'+width+'.png',fullPage:true})
      console.log(width,await page.evaluate(()=>[document.body.scrollHeight,...Array.from(document.querySelectorAll('.sa-scroll')).map(e=>e.scrollWidth-e.clientWidth)]))
    }
  }
  console.log(engine,'widths',widths.length,JSON.stringify(failures))
  await page.setViewportSize({width:1440,height:970})
  if(engine==='chrome') {
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    for(const v of axe.violations) failures.push([v.id,v.nodes[0].target,v.nodes[0].failureSummary])
  }
  const select=page.getByLabel('Dashboard date range')
  assert.equal(await select.inputValue(),'1M')
  await select.selectOption('7D')
  await page.locator('.sa-ranges [aria-pressed=true]').filter({hasText:'7D'}).waitFor()
  await page.locator('.sa-ranges button').last().click()
  assert.equal(await select.inputValue(),'1Y')
  await select.selectOption('custom')
  await page.locator('input[name=from]').fill('2025-01-01')
  await page.locator('input[name=to]').fill('2025-01-31')
  await page.getByRole('button',{name:'Apply range'}).click()
  await page.locator('.sa-kpi').nth(2).getByText('$0.00',{exact:true}).waitFor()
  assert.equal(await page.locator('.sa-kpi strong').nth(3).textContent(),'$0.00')
  const graph=page.locator('.sa-graph')
  await graph.focus()
  await page.keyboard.press('Home')
  const first=await graph.locator('output').textContent()
  await page.keyboard.press('ArrowRight')
  assert.notEqual(await graph.locator('output').textContent(),first)
  await page.keyboard.press('Escape')
  await graph.locator('output').waitFor({state:'hidden'})
  await page.getByLabel('About platform overview').click()
  await page.getByText(/Simulated session counts/).waitFor()
  await page.getByLabel('Admin Access Controls role').selectOption('SALES_AGENT')
  await page.locator('.sa-access').first().getByText('Clients (Assigned)').waitFor()
  const details=page.locator('.sa-detail').first()
  await details.click()
  await page.getByRole('dialog').getByText('Read-only demo preview.').waitFor()
  await page.keyboard.press('Escape')
  await page.getByLabel('Platform notifications').click()
  await page.locator('.portal-menu-popover:visible').getByText('Notifications',{exact:true}).waitFor()
  await page.locator('.portal-menu-popover:visible').getByText('No platform notifications.').waitFor()
  await page.locator('.portal-menu-popover:visible').getByRole('link',{name:'View all notifications'}).waitFor()
  await page.keyboard.press('Escape')
  await page.getByLabel('Search platform').fill('missing-test-xyz')
  await page.getByText('No matching records.').waitFor()
  await page.getByLabel('Clear search').click()
  for(const selector of ['.sa-kpi a','.sa-monitor a','.sa-quick a']){
    const links=page.locator(selector)
    const count=await links.count()
    for(let i=0;i<count;i++){
      const href=await links.nth(i).getAttribute('href')
      await links.nth(i).click()
      await page.getByRole('heading',{name:href==='/super-admin/users'?'Users & Clients':href==='/super-admin/admins'?'Admin Management':href==='/super-admin/sales'?'Sales Team':href==='/super-admin/trading-accounts'?'Trading Accounts':href==='/super-admin/kyc'?'KYC / Verification':href==='/super-admin/deposits'?'Deposits':href==='/super-admin/withdrawals'?'Withdrawals':href==='/super-admin/financial-oversight'?'Financial Oversight':href==='/super-admin/roles'?'Roles & Permissions':href==='/super-admin/approvals'?'Approval Center':href==='/super-admin/promotions'?'Promotions Management':href==='/super-admin/partners'?'IB & Partners':href==='/super-admin/reports'?'Reports & Analytics':href==='/super-admin/cms'?'CMS / Website Content':href==='/super-admin/settings'?'System Settings':href==='/super-admin/activity'?'Activity Logs':href==='/super-admin/notifications'?'Notifications Center':'Upcoming module',exact:true}).waitFor()
      assert.equal(new URL(page.url()).pathname,href)
      if(href==='/super-admin/reports' || href==='/super-admin/cms' || href==='/super-admin/settings' || href==='/super-admin/activity' || href==='/super-admin/notifications') await page.getByRole('navigation',{name:'Portal navigation'}).getByRole('link',{name:'Dashboard',exact:true}).click()
      else if(href==='/super-admin/trading-accounts' || href==='/super-admin/kyc' || href==='/super-admin/deposits' || href==='/super-admin/withdrawals' || href==='/super-admin/financial-oversight' || href==='/super-admin/promotions' || href==='/super-admin/partners') await page.getByText('Platform dashboard',{exact:true}).click()
      else await page.getByText('Back to dashboard').click()
      await page.locator('.sa-board').waitFor()
    }
  }
  if(engine==='chrome'){
    const mobile=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
    const touch=await mobile.newPage()
    await touch.route('https://**/*',r=>r.abort())
    await login(touch)
    await touch.locator('.sa-board').waitFor()
    await touch.getByLabel('Toggle sidebar').tap()
    await touch.getByRole('dialog').getByRole('link',{name:'Users & Clients'}).tap()
    await touch.getByRole('heading',{name:'Users & Clients',exact:true}).waitFor()
    await touch.getByLabel('Toggle sidebar').count()
    await touch.goto(base+'/super-admin/dashboard')
    await touch.locator('.sa-ranges button').first().tap()
    await touch.locator('.sa-graph').waitFor()
    const mobileAudit=await new AxeBuilder({page:touch}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    assert.deepEqual(mobileAudit.violations.map(v=>[v.id,v.nodes[0].target]),[])
    await mobile.close()
    const store='foxnance.demo-financial.v1.demo-client'
    await page.evaluate(key=>localStorage.setItem(key,'invalid'),store)
    await page.reload()
    await page.locator('.sa-state [role=alert]').waitFor()
    await page.evaluate(key=>localStorage.removeItem(key),store)
    await page.locator('.sa-state button').click()
    await page.locator('.sa-board').waitFor()
  }
  console.log(engine,'dashboard interactions passed')
  assert.deepEqual(failures,[])
} finally { await browser.close() }
