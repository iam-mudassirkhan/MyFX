import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const requireTools = createRequire(new URL('../.tools/package.json', import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const { chromium, firefox, webkit } = requireTools('playwright-core')
const { AxeBuilder } = requireTools('@axe-core/playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:4187'
const root = '/client/funds/withdraw'
const out = '.tools/qa/withdrawals'
mkdirSync(out, { recursive: true })
const start = 'MT5-784564'

async function open(page, path) {
  await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 90000 })
}
async function login(page, email = 'client@foxnance.com') {
  await open(page, '/sign-in')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
}
async function heading(page, name) {
  await page.getByRole('heading', { name, exact: true }).waitFor()
}
async function authorizeFixture(page) {
  await page.evaluate(() => localStorage.setItem('foxnance.demo-kyc.v1.demo-client',
    JSON.stringify({ version: 1, ownerId: 'demo-client', status: 'approved', draft: null, requests: [] })))
}
async function widthCheck(page, width) {
  await page.setViewportSize({ width, height: 950 })
  const [client, scroll] = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth])
  assert.ok(scroll <= client + 1, 'Page overflows at ' + width + ': ' + scroll)
}

for (const name of process.argv.slice(3).length ? process.argv.slice(3) : ['chrome']) {
  const engine = name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium
  if (engine !== chromium && !existsSync(engine.executablePath())) { console.log(name, 'not installed'); continue }
  const browser = await engine.launch(engine === chromium ? { channel: name } : {})
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' })
    await context.route('https://**/*', (route) => route.abort())
    const page = await context.newPage()
    page.setDefaultTimeout(45000)
    await login(page)
    await page.waitForURL('**/client/dashboard')
    const sidebar = page.getByRole('navigation', { name: 'Portal navigation' })
    await sidebar.getByRole('link', { name: 'Withdraw', exact: true }).click()
    await heading(page, 'Withdraw Funds')
    await page.getByRole('option', { name: new RegExp(start) }).waitFor({ state: 'attached' })
    await page.getByLabel('Trading account').selectOption('live-start')
    await page.getByText('Complete identity verification first.').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Continue to Review' }).isDisabled(), true)
    assert.equal(await sidebar.getByRole('link', { name: 'Withdraw', exact: true }).getAttribute('aria-current'), 'page')
    await authorizeFixture(page)

    if (name === 'chrome') {
      await open(page, '/client/dashboard')
      await page.locator('.portal-quick').getByRole('link', { name: 'Withdraw', exact: true }).click()
      await heading(page, 'Withdraw Funds')
      await open(page, '/client/dashboard')
      await page.getByLabel('Actions for ' + start).click()
      await page.getByRole('link', { name: 'Withdraw funds', exact: true }).click()
      assert.equal(await page.getByLabel('Trading account').inputValue(), 'live-start')
      await open(page, '/client/trading-accounts')
      await page.getByLabel('Actions for ' + start).click()
      await page.getByRole('link', { name: 'Withdraw funds', exact: true }).click()
      assert.equal(await page.getByLabel('Trading account').inputValue(), 'live-start')
      await open(page, '/client/trading-accounts/live-start')
      await page.getByRole('link', { name: 'Withdraw funds', exact: true }).click()
      assert.equal(await page.getByLabel('Trading account').inputValue(), 'live-start')
      await open(page, root + '?accountId=foreign')
      await page.getByText(/Requested account is unavailable/).waitFor()
      assert.equal(await page.getByLabel('Trading account').inputValue(), '')
    }

    await open(page, root + '?accountId=live-start')
    assert.equal(await page.getByLabel('Trading account').inputValue(), 'live-start')
    await page.getByRole('radio', { name: /E-Wallet/ }).check()
    await page.getByLabel('Sample payout destination').selectOption('sample-wallet-1')
    assert.equal(await page.getByRole('button', { name: 'Continue to Review' }).isDisabled(), true)
    await page.getByRole('radio', { name: /Bank Transfer/ }).check()
    await page.getByLabel('Sample payout destination').selectOption('sample-bank-1')
    await page.getByRole('button', { name: 'Use maximum' }).click()
    assert.equal(await page.getByLabel('Withdrawal amount (USD)').inputValue(), '1500.00')
    await page.getByLabel('Withdrawal amount (USD)').fill('1.123')
    await page.getByRole('button', { name: 'Continue to Review' }).click()
    await page.getByRole('alert').filter({ hasText: /two decimal/ }).waitFor()
    await page.getByLabel('Withdrawal amount (USD)').fill('1000')
    if (name === 'chrome') {
      for (const width of [320, 390, 768, 1024, 1440, 2560]) {
        await widthCheck(page, width)
        if ([390, 768, 1440].includes(width)) await page.screenshot({ path: out + '/withdraw-' + width + '.png', fullPage: true })
      }
      await widthCheck(page, 1440)
      const axe = await new AxeBuilder({ page }).include('.withdrawal-page').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      assert.deepEqual(axe.violations.map(({ id }) => id), [])
    }
    await page.getByRole('button', { name: 'Continue to Review' }).focus()
    await page.keyboard.press('Enter')
    await heading(page, 'Review withdrawal request')
    if (name === 'chrome') {
      await page.goBack()
      assert.equal(await page.getByLabel('Withdrawal amount (USD)').inputValue(), '1000')
      await page.goForward()
      await heading(page, 'Review withdrawal request')
    }
    await page.reload({ waitUntil: 'domcontentloaded' })
    await heading(page, 'Review withdrawal request')
    assert.equal(await page.getByRole('button', { name: 'Confirm Withdrawal Request' }).isDisabled(), true)
    await page.getByLabel(/I understand this is a simulated request/).check()
    await page.getByRole('button', { name: 'Confirm Withdrawal Request' }).evaluate((button) => { button.click(); button.click() })
    await heading(page, 'Pending Review')
    assert.equal(await page.getByRole('button', { name: /approve|mark completed/i }).count(), 0)
    const detail = page.url()
    const record = await page.evaluate(() => JSON.parse(localStorage.getItem('foxnance.demo-financial.v1.demo-client')))
    assert.equal(record.withdrawals.length, 1)
    assert.equal(record.movements.length, 0)
    assert.equal(record.withdrawals[0].amounts.debit.minor, 100000)

    await page.reload({ waitUntil: 'domcontentloaded' })
    await heading(page, 'Pending Review')
    await page.getByRole('link', { name: 'View Trading Account' }).click()
    await heading(page, 'Withdrawal funds')
    await page.getByText('$500.00', { exact: true }).waitFor()
    await page.getByText('$1,500.00', { exact: true }).first().waitFor()
    await open(page, '/client/trading-accounts')
    await page.getByText('Reserved $1,000.00', { exact: true }).waitFor()
    await open(page, '/client/dashboard')
    await page.getByText('$5,000.00', { exact: true }).waitFor()
    await page.locator('.portal-transactions').getByRole('link', { name: 'Withdrawal', exact: true }).click()
    await heading(page, 'Pending Review')
    assert.equal(page.url(), detail)
    await page.getByLabel('Notifications, unread').click()
    await page.getByRole('link', { name: 'View withdrawal details' }).first().waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Cancel withdrawal', exact: true }).click()
    await page.getByRole('button', { name: 'Confirm cancellation' }).click()
    await heading(page, 'Cancelled')
    await page.getByRole('link', { name: 'View Trading Account' }).click()
    await heading(page, 'Withdrawal funds')
    await page.getByText('$0.00', { exact: true }).first().waitFor()
    if (name === 'chrome') {
      const secondTab = await context.newPage()
      await login(secondTab)
      await secondTab.waitForURL('**/client/dashboard')
      for (const tab of [page, secondTab]) {
        await open(tab, root + '?accountId=live-start')
        await tab.getByLabel('Sample payout destination').selectOption('sample-bank-1')
        await tab.getByLabel('Withdrawal amount (USD)').fill('1000')
        await tab.getByRole('button', { name: 'Continue to Review' }).click()
        await tab.getByLabel(/I understand this is a simulated request/).check()
      }
      await Promise.all([page, secondTab].map((tab) => tab.getByRole('button', { name: 'Confirm Withdrawal Request' }).click()))
      const winner = await Promise.race([page, secondTab].map(async (tab) => {
        await tab.waitForURL('**/client/funds/withdraw/wd-*')
        return tab
      }))
      const retry = winner === page ? secondTab : page
      await retry.getByRole('alert').filter({ hasText: /Insufficient withdrawable funds|insufficient withdrawable funds/ }).waitFor()
      const concurrentRequests = await winner.evaluate(() =>
        JSON.parse(localStorage.getItem('foxnance.demo-financial.v1.demo-client')).withdrawals.filter((item) => item.status === 'pending_review'))
      assert.equal(concurrentRequests.length, 1)
      await winner.getByRole('button', { name: 'Cancel withdrawal', exact: true }).click()
      await winner.getByRole('button', { name: 'Confirm cancellation' }).click()
      await heading(winner, 'Cancelled')
      await retry.getByRole('button', { name: 'Confirm Withdrawal Request' }).click()
      await heading(retry, 'Pending Review')
      await secondTab.close()

      const mobile = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, reducedMotion: 'reduce' })
      await mobile.route('https://**/*', (route) => route.abort())
      const touch = await mobile.newPage()
      await login(touch)
      await touch.waitForURL('**/client/dashboard')
      await touch.getByRole('button', { name: 'Toggle sidebar' }).tap()
      await touch.getByRole('dialog', { name: 'Portal navigation' }).getByRole('link', { name: 'Withdraw', exact: true }).tap()
      await heading(touch, 'Withdraw Funds')
      await mobile.close()

      const other = await browser.newContext()
      await other.route('https://**/*', (route) => route.abort())
      const admin = await other.newPage()
      await login(admin, 'admin@foxnance.com')
      await admin.waitForURL('**/admin/dashboard')
      await open(admin, root)
      await heading(admin, 'Access denied')
      await other.close()
    }
    await context.close()
    console.log(name, 'withdrawal navigation, configuration, review, reservation, cancellation and synchronization passed')
  } finally { await browser.close() }
}
