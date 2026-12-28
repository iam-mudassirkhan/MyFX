import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
process.env.VITE_DASHBOARD_DEMO = 'true'
const server = await createServer({ server: { host: '127.0.0.1', port: 4193, strictPort: true } })
await server.listen()
mkdirSync('.tools/qa/dashboard-theme', { recursive: true })
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  for (const width of [1440, 768, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', hasTouch: width < 600 })
    const page = await context.newPage()
    await page.route('https://**/*', (route) => route.abort())
    await page.goto('http://127.0.0.1:4193/sign-in', { waitUntil: 'domcontentloaded', timeout: 120000 })
    await page.getByLabel('Email address').fill('client@foxnance.com')
    await page.getByLabel('Password', { exact: true }).fill('123456')
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    await page.waitForURL('**/client/dashboard')
    for (const [path, title, name] of [
      ['/client/dashboard', 'Welcome Back, John Doe!', 'overview'],
      ['/client/trading-accounts', 'My Trading Accounts', 'accounts'],
      ['/client/trading-accounts/open-live', 'Open Trading Account', 'open-account'],
      ['/client/kyc-verification', 'Identity Verification', 'kyc'],
      ['/client/funds/deposit', 'Deposit Funds', 'deposit'],
    ]) {
      await page.goto('http://127.0.0.1:4193' + path, { waitUntil: 'domcontentloaded', timeout: 120000 })
      const heading = page.getByRole('heading', { name: title, exact: true })
      await heading.waitFor()
      assert.equal(await page.getByText(/^Demo only$/i).count(), 0)
      assert.equal(await heading.evaluate((el) => getComputedStyle(el).borderLeftColor), 'rgb(237, 31, 55)')
      const sizes = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }))
      assert.ok(sizes.content <= sizes.viewport + 1, name + ' overflows at ' + width + ': ' + JSON.stringify(sizes))
      await page.screenshot({ path: '.tools/qa/dashboard-theme/' + name + '-' + width + '.png', fullPage: true, animations: 'disabled' })
    }
    await context.close()
    console.log('Dashboard theme and responsive checks passed at ' + width + 'px')
  }
} finally {
  await browser?.close()
  await server.close()
}