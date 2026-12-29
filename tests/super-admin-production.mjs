import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../.tools/package.json',import.meta.url))('playwright-core')
const browser=await chromium.launch({channel:'chrome'})
const base=process.argv[2] ?? 'http://127.0.0.1:4232'
try {
  const page=await browser.newPage()
  await page.route('https://**/*',route=>route.abort())
  await page.goto(base+'/sign-in')
  await page.getByLabel('Email address').fill('superadmin@foxnance.com')
  await page.getByLabel('Password',{exact:true}).fill('123456')
  await page.getByRole('button',{name:'Log in',exact:true}).click()
  await page.getByText(/Login is not connected yet/).waitFor()
  await page.evaluate(()=>sessionStorage.setItem('foxnance.dashboard-demo.v1','SUPER_ADMIN'))
  await page.goto(base+'/super-admin/dashboard',{waitUntil:'domcontentloaded'})
  await page.waitForURL('**/sign-in')
  assert.equal(await page.locator('.sa').count(),0)
  console.log('Standard production rejected demo login and ignored session marker')
  for(const path of ['/','/markets/forex','/markets/precious-metals','/markets/indices','/markets/commodities',
    '/markets/shares-cfds','/markets/crypto-cfds','/accounts','/accounts/compare','/accounts/trading-conditions',
    '/platforms/metatrader-5','/platforms/webtrader']){
    const response=await page.goto(base+path,{waitUntil:'domcontentloaded'})
    assert.equal(response.status(),200)
    await page.locator('h1').first().waitFor()
    assert.equal(page.url(),base+(path==='/accounts'?'/#accounts':path))
    assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/)
    console.log('Rendered',path)
  }
} finally {await browser.close()}
