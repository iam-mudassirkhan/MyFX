import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

process.env.VITE_DASHBOARD_DEMO = 'true'
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const base = process.argv[2] ?? 'http://127.0.0.1:5190'
const server = process.argv[2] ? null : await createServer({ server: { host: '127.0.0.1', port: 5190, strictPort: true } })
await server?.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(120000)
  await page.route('https://**/*', (route) => route.abort())
  await page.route(/\/src\/dashboard\/demoServices\.ts(?:\?|$)/, async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    const fixture = `
      window.__depositFixture = true;
      const originalAccounts = demoServices.deposits.accounts;
      const originalSubmit = demoServices.deposits.submit;
      let submits = 0;
      demoServices.deposits.accounts = (...args) => !window.__allowDepositRead
        ? Promise.reject(new Error('Synthetic read failure')) : originalAccounts(...args);
      demoServices.deposits.submit = (...args) => {
        window.__depositKeys = [...(window.__depositKeys || []), args[2]];
        return ++submits === 1 ? Promise.reject(new Error('Synthetic submission failure')) : originalSubmit(...args);
      };
    `
    await route.fulfill({ response, body: source + '\n' + fixture })
  })
  await page.goto(base + '/sign-in', { waitUntil: 'commit', timeout: 120000 })
  await page.getByLabel('Email address').fill('client@foxnance.com')
  await page.getByLabel('Password', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL('**/client/dashboard')
  await page.evaluate(() => localStorage.setItem('foxnance.demo-kyc.v1.demo-client',
    JSON.stringify({ version: 1, ownerId: 'demo-client', status: 'approved', draft: null, requests: [] })))
  await page.goto(base + '/client/funds/deposit', { waitUntil: 'commit', timeout: 120000 })
  await page.waitForFunction(() => window.__depositFixture === true)
  await page.getByText('This data couldn’t be loaded.').waitFor()
  await page.evaluate(() => { window.__allowDepositRead = true })
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.getByLabel('Trading account').selectOption('live-start')
  await page.getByRole('radio', { name: /E-wallet/ }).check()
  await page.getByLabel('Deposit amount (USD)').fill('250.25')
  await page.getByRole('button', { name: 'Continue to Review' }).click()
  await page.getByLabel(/I understand this is a simulated request/).check()
  await page.getByRole('button', { name: 'Confirm Deposit Request' }).click()
  await page.getByRole('alert').filter({ hasText: 'Your selections are retained' }).waitFor()
  await page.getByRole('button', { name: 'Confirm Deposit Request' }).click()
  await page.getByRole('heading', { name: 'Pending', exact: true }).waitFor()
  const keys = await page.evaluate(() => window.__depositKeys)
  assert.equal(keys.length, 2)
  assert.equal(keys[0], keys[1])
  console.log('Deposit read failure, retry, retained review and idempotent submission retry passed')
} finally {
  await browser?.close()
  await server?.close()
}
