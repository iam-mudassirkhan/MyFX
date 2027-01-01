import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium } = createRequire(new URL('../.tools/package.json',import.meta.url))('playwright-core')
const base = process.argv[2] ?? 'http://127.0.0.1:5232'
const browser = await chromium.launch({ channel:'chrome' })
try {
  for (const user of ['superadmin','admin','sales','client']) {
    const page = await browser.newPage({ viewport:{width:1440,height:900} })
    page.setDefaultTimeout(15000)
    page.on('pageerror',e=>console.error(e))
    await page.route('https://**/*',r=>r.abort())
    const home = '/super-admin/dashboard'
    await page.goto(base + home,{waitUntil:'domcontentloaded'})
    await page.waitForURL('**/sign-in')
    await page.getByLabel('Email address').fill(user+'@foxnance.com')
    await page.getByLabel('Password',{exact:true}).fill('123456')
    await page.getByRole('button',{name:'Log in',exact:true}).click()
    if (user !== 'superadmin') {
      await page.waitForURL('**/'+user+'/dashboard')
      await page.goto(base+'/super-admin/approvals')
      await page.getByRole('heading',{name:'Access denied'}).waitFor()
      assert.equal(await page.locator('.sa').count(),0)
    } else {
      await page.waitForURL('**'+home)
      await page.reload()
      await page.getByRole('heading',{name:'Super Admin Dashboard'}).waitFor()
      assert.equal(await page.locator('.portal-nav-link').count(),18)
      await page.locator('.sa-board').waitFor()
      const tile=page.locator('.sa-tile').first()
      await tile.hover()
      await page.waitForFunction(()=>document.querySelector('.sa-tile').style.getPropertyValue('--spot-x') !== '')
      await page.locator('.sa-tile[data-tilting]').waitFor()
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.mouse.move(0,0)
      await tile.hover()
      assert.equal(await tile.evaluate(e=>getComputedStyle(e).transform),'none')
      assert.equal(await page.locator('.sa-tile[data-tilting]').count(),0)
      await page.mouse.move(0,0)
      const toggle = page.getByRole('button',{name:'Toggle sidebar'})
      await toggle.click()
      assert.equal(await page.locator('aside').isVisible(), false)
      await toggle.click()
      const links=page.locator('.portal-sidebar .portal-nav-link')
      for(let i=1;i<18;i++){
        await links.nth(i).click()
        await page.getByRole('heading',{name:i===1?'Users & Clients':i===2?'Admin Management':i===3?'Sales Team':i===4?'Trading Accounts':i===5?'KYC / Verification':i===6?'Deposits':i===7?'Withdrawals':i===8?'IB & Partners':i===9?'Promotions Management':i===10?'Reports & Analytics':i===11?'CMS / Website Content':i===12?'System Settings':i===13?'Roles & Permissions':i===14?'Approval Center':i===15?'Activity Logs':i===16?'Notifications Center':i===17?'Financial Oversight':'Upcoming module',exact:true}).waitFor()
        assert.equal(await links.nth(i).getAttribute('aria-current'),'page')
        if(i===3) {
          assert.equal(new URL(page.url()).pathname,'/super-admin/sales')
          await page.getByText('Total Representatives',{exact:true}).waitFor()
        }
        if(i===2) {
          assert.equal(new URL(page.url()).pathname,'/super-admin/admins')
          await page.getByText('Total Administrators',{exact:true}).waitFor()
        }
      }
      await page.getByRole('link',{name:'Platform dashboard',exact:true}).click()
      const search = page.getByLabel('Search platform')
      await search.fill('MT5-784564')
      await page.locator('.sa-results a').first().waitFor()
      await search.press('ArrowDown')
      await page.keyboard.press('Escape')
      assert.equal(await search.evaluate(el=>el===document.activeElement),true)
      await page.getByLabel('Clear search').click()
      for(const width of [820,320]){
        await page.setViewportSize({width,height:750})
        await toggle.click()
        await page.getByRole('dialog').getByText('Approval Center').click()
        await page.getByRole('heading',{name:'Approval Center'}).waitFor()
        await page.getByText('Back to dashboard').click()
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      }
      await page.getByLabel('SA Super Admin Platform Owner profile menu').click()
      await page.getByText('Log out',{exact:true}).click()
      await page.waitForURL('**/sign-in')
    }
    console.log(user,'passed')
    await page.close()
  }
} finally {await browser.close()}
