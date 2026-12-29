import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'
import { demoDepositFees } from './helpers/demo-deposit-fees.mjs'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const owner = 'demo-client'
const financialKey = 'foxnance.demo-financial.v1.' + owner
process.env.VITE_DASHBOARD_DEMO = 'true'
const server = await createServer({
  plugins: [demoDepositFees],
  server: { host: '127.0.0.1', port: 0, strictPort: true },
})
let browser
try {
  await server.listen()
  const { port } = server.httpServer.address()
  const base = 'http://127.0.0.1:' + port
  browser = await chromium.launch({ channel: 'chrome' })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  try {
    await context.route('https://**/*', (route) => route.abort())
    await context.addInitScript((key) => {
      const original = Storage.prototype.setItem
      window.financeWrites = { failed: false, attempts: 0 }
      window.financeChanges = 0
      window.addEventListener('storage', (event) => {
        if (event.key === key) window.financeChanges++
      })
      Storage.prototype.setItem = function (name, value) {
        if (this === localStorage && name === key) {
          window.financeWrites.attempts++
          if (window.financeWrites.failed) throw new DOMException('Synthetic quota fault', 'QuotaExceededError')
        }
        return original.call(this, name, value)
      }
    }, financialKey)
    const open = async (page, url) => { await page.goto(base + url, { waitUntil: 'commit' }) }
    const heading = (page, name) => page.getByRole('heading', { name, exact: true }).first().waitFor()
    const button = (page, name) => page.getByRole('button', { name, exact: true })
    const finance = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), financialKey)
    const failSave = (page, failed) => page.evaluate((value) => { window.financeWrites.failed = value }, failed)
    const login = async (page) => {
      await open(page, '/sign-in')
      await page.getByLabel('Email address').fill('client@foxnance.com')
      await page.getByLabel('Password', { exact: true }).fill('123456')
      await button(page, 'Log in').click()
      await page.waitForURL('**/client/dashboard')
    }
    const page = await context.newPage(), peer = await context.newPage()
    for (const tab of [page, peer]) {
      tab.setDefaultTimeout(40000)
      await login(tab)
    }
    await page.evaluate(() => localStorage.setItem('foxnance.demo-kyc.v1.demo-client',
      JSON.stringify({ version: 1, ownerId: 'demo-client', status: 'approved', draft: null, requests: [] })))
    await open(peer, '/client/trading-accounts')
    await peer.getByRole('link', { name: 'MT5-784564', exact: true }).waitFor()
    await peer.getByLabel('Search accounts').fill('784564')
    await open(page, '/client/funds/withdraw?accountId=live-start')
    await page.getByRole('radio', { name: /Bank Transfer/ }).check()
    await page.getByLabel('Sample payout destination').selectOption('sample-bank-1')
    await page.getByLabel('Withdrawal amount (USD)').fill('400')
    await button(page, 'Continue to Review').click()
    await page.getByLabel(/I understand this is a simulated request/).check()
    const confirmWithdrawal = button(page, 'Confirm Withdrawal Request')
    await failSave(page, true)
    await confirmWithdrawal.evaluate((control) => { control.click(); control.click() })
    await page.getByRole('alert').filter({ hasText: /storage could not save/i }).waitFor()
    assert.match(page.url(), /#review$/)
    assert.equal(await finance(peer), null)
    assert.equal(await peer.evaluate(() => window.financeChanges), 0)
    assert.equal(await peer.getByText('Reserved $400.00', { exact: true }).count(), 0)
    const reviewReference = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem('foxnance.demo-withdrawal-draft.v1.demo-client')).key)
    assert.ok(reviewReference)

    await failSave(page, false)
    await confirmWithdrawal.evaluate((control) => { control.click(); control.click() })
    await heading(page, 'Pending Review')
    const withdrawal = (await finance(peer)).withdrawals[0]
    assert.equal(withdrawal.idempotencyKey, reviewReference)
    assert.equal((await finance(peer)).withdrawals.length, 1)
    assert.equal((await finance(peer)).movements.length, 0)
    await peer.getByText('Reserved $400.00', { exact: true }).waitFor()
    assert.equal(await peer.getByLabel('Search accounts').inputValue(), '784564')
    await button(page, 'Cancel withdrawal').click()
    await button(page, 'Confirm cancellation').click()
    await heading(page, 'Cancelled')
    await peer.getByText('Reserved $400.00', { exact: true }).waitFor({ state: 'hidden' })

    await open(page, '/client/funds/deposit?accountId=live-start')
    await page.getByRole('radio', { name: /Bank transfer/i }).check()
    await page.getByLabel('Deposit amount (USD)').fill('125.50')
    await button(page, 'Continue to Review').click()
    await page.getByLabel(/I understand this is a simulated request/).check()
    const confirmDeposit = button(page, 'Confirm Deposit Request')
    await failSave(page, true)
    await confirmDeposit.evaluate((control) => { control.click(); control.click() })
    await page.getByRole('alert').filter({ hasText: /selections are retained/i }).waitFor()
    assert.equal((await finance(peer)).deposits.length, 0)
    await failSave(page, false)
    await confirmDeposit.evaluate((control) => { control.click(); control.click() })
    await heading(page, 'Pending')
    const receipt = page.url()
    await peer.goto(receipt, { waitUntil: 'domcontentloaded' })
    await heading(peer, 'Pending')
    const pending = await finance(page)
    assert.equal(pending.deposits.length, 1)
    assert.equal(pending.movements.length, 0)
    const settle = () => page.evaluate(async ({ ownerId, reference }) => {
      const { mockFinancialRepository } = await import('/src/dashboard/mockFinancialRepository.ts')
      const complete = () => mockFinancialRepository.transition(ownerId,
        { reviewerId: 'isolated-test-reviewer', transactionId: reference, status: 'completed' }, ['finance:simulate'])
      const outcomes = await Promise.allSettled([complete(), complete()])
      for (const outcome of outcomes) if (outcome.status === 'rejected') throw outcome.reason
    }, { ownerId: owner, reference: pending.deposits[0].id })

    await failSave(page, true)
    await assert.rejects(settle(), /storage could not save/i)
    assert.deepEqual(await finance(peer), pending)
    await heading(page, 'Pending')
    await heading(peer, 'Pending')
    await failSave(page, false)
    await settle()
    await Promise.all([heading(page, 'Completed'), heading(peer, 'Completed')])
    assert.equal(page.url(), receipt)
    assert.equal(peer.url(), receipt)
    assert.deepEqual((await finance(peer)).movements.map((movement) => movement.amount.minor), [12550])
    await open(peer, '/client/dashboard')
    await peer.getByText('$5,125.50', { exact: true }).first().waitFor()
    console.log('Financial confirmations, stable retry reference, and same-tab and cross-tab settlement passed')
  } finally { await context.close() }
} finally {
  await browser?.close()
  await server.close()
}
