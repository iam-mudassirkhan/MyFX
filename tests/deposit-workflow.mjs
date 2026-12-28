import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { mkdirSync, existsSync } from 'node:fs'
const req = createRequire(new URL('../.tools/package.json', import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const { chromium, firefox, webkit } = req('playwright-core')
const { AxeBuilder } = req('@axe-core/playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:4186'
const out = '.tools/qa/deposits'
mkdirSync(out, { recursive: true })
async function login(page) {
  await page.goto(base + '/sign-in')
  await page.getByLabel('Email address').fill('client@foxnance.com')
  await page.getByLabel('Password', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL('**/client/dashboard')
}
async function noOverflow(page) {
  await page.waitForTimeout(350)
  const [width, scroll] = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth])
  assert.ok(scroll <= width + 1, width + '/' + scroll)
}
for (const name of process.argv.slice(3).length ? process.argv.slice(3) : ['chrome']) {
  const engine = name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium
  if (engine !== chromium && !existsSync(engine.executablePath())) { console.log(name, 'unavailable'); continue }
  const browser = await engine.launch(engine === chromium ? { channel: name } : {})
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('https://**/*', (route) => route.abort())
    await login(page)
    const nav = page.getByRole('navigation', { name: 'Portal navigation' })
    await nav.getByRole('link', { name: 'Deposit', exact: true }).click()
    await page.getByText('No eligible live accounts are available.').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Continue to Review' }).isDisabled(), true)
    // Isolated synthetic fixture. The client UI cannot approve KYC.
    await page.evaluate(() => localStorage.setItem('foxnance.demo-kyc.v1.demo-client',
      JSON.stringify({ version: 1, ownerId: 'demo-client', status: 'approved', draft: null, requests: [] })))
    await page.reload()
    if (name === 'chrome') {
      await page.goto(base + '/client/dashboard', { waitUntil: 'domcontentloaded' })
      await page.locator('.portal-quick').getByRole('link', { name: 'Deposit', exact: true }).click()
      await page.getByRole('heading', { name: 'Deposit Funds' }).waitFor()
      await page.goto(base + '/client/dashboard', { waitUntil: 'domcontentloaded' })
      await page.getByLabel('Actions for MT5-784563').click()
      await page.getByRole('link', { name: 'Deposit funds' }).click()
      assert.equal(await page.getByLabel('Trading account').inputValue(), 'live-prime')
      await page.goto(base + '/client/trading-accounts', { waitUntil: 'domcontentloaded' })
      await page.getByLabel('Actions for MT5-784563').click()
      await page.getByRole('link', { name: 'Deposit funds' }).click()
      assert.equal(await page.getByLabel('Trading account').inputValue(), 'live-prime')
    }
    await page.getByLabel('Trading account').selectOption('live-start')
    await page.getByRole('radio', { name: /Credit \/ debit card/ }).check()
    await page.getByLabel('Deposit amount (USD)').fill('1.234')
    await page.getByRole('button', { name: 'Continue to Review' }).click()
    await page.getByRole('alert').waitFor()
    await page.getByLabel('Deposit amount (USD)').fill('125.50')
    if (name === 'chrome') {
      for (const width of [320, 390, 768, 1024, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: 960 }); await noOverflow(page)
        if ([390, 768, 1440].includes(width)) {
          await page.mouse.move(0, 0); await page.waitForTimeout(450)
          await page.screenshot({ path: out + '/deposit-' + width + '.png', fullPage: true })
        }
      }
      await page.setViewportSize({ width: 1440, height: 960 })
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(axe.violations.map((v) => v.id), [])
      await page.getByRole('button', { name: 'Continue to Review' }).focus()
      await page.keyboard.press('Enter')
    } else await page.getByRole('button', { name: 'Continue to Review' }).click()
    await page.getByRole('heading', { name: 'Review deposit request' }).waitFor()
    if (name === 'chrome') {
      await page.setViewportSize({ width: 390, height: 844 })
      const summary = await page.getByRole('heading', { name: 'Deposit summary' }).boundingBox()
      const confirm = await page.getByRole('button', { name: 'Confirm Deposit Request' }).boundingBox()
      assert.ok(summary && confirm && summary.y < confirm.y, 'Mobile review must show the summary before confirmation')
      await noOverflow(page)
      await page.setViewportSize({ width: 1440, height: 960 })
    }
    await page.goBack()
    assert.equal(await page.getByLabel('Deposit amount (USD)').inputValue(), '125.50')
    await page.goForward()
    const other = name === 'chrome' ? await context.newPage() : null
    if (other) {
      await login(other)
      await other.getByText('$5,000.00', { exact: true }).waitFor()
    }
    await page.getByLabel(/I understand this is a simulated request/).check()
    await page.getByRole('button', { name: 'Confirm Deposit Request' }).evaluate((b) => { b.click(); b.click() })
    await page.getByRole('heading', { name: 'Pending', exact: true }).waitFor()
    const detailUrl = page.url()
    await page.reload()
    await page.getByRole('heading', { name: 'Pending', exact: true }).waitFor()
    assert.equal(await page.locator('input[type=file], input[autocomplete^=cc-]').count(), 0)
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('foxnance.demo-financial.v1.demo-client')))
    assert.equal(stored.deposits.length, 1); assert.equal(stored.movements.length, 0)
    assert.equal(stored.deposits[0].amounts.requested.minor, 12550)
    if (other) {
      await other.locator('.portal-transactions').getByRole('link', { name: 'Deposit', exact: true }).waitFor()
      await other.close()
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await page.getByRole('button', { name: 'Copy reference' }).click()
      await page.getByText('Reference copied.').waitFor()
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), stored.deposits[0].id)
    }
    await page.getByRole('link', { name: 'View Trading Account' }).click()
    await page.getByRole('heading', { name: 'Deposit requests' }).waitFor()
    await page.getByText('$1,500.00', { exact: true }).first().waitFor()
    await page.getByRole('link', { name: 'Deposit funds', exact: true }).click()
    assert.equal(await page.getByLabel('Trading account').inputValue(), 'live-start')
    await page.goto(base + '/client/funds/deposit?accountId=foreign')
    await page.getByText('The requested account is unavailable for funding.').waitFor()
    assert.equal(await page.getByLabel('Trading account').inputValue(), '')
    await page.goto(base + '/client/dashboard')
    await page.locator('.portal-transactions').getByRole('link', { name: 'Deposit', exact: true }).waitFor()
    await page.getByText('$5,000.00', { exact: true }).first().waitFor()
    await page.locator('.portal-transactions').getByRole('link', { name: 'Deposit', exact: true }).click()
    assert.equal(page.url(), detailUrl)
    assert.deepEqual(errors, [])
    await context.close()
    if (name === 'chrome') {
      const mobile = await browser.newContext({ viewport: { width: 320, height: 760 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
      const p = await mobile.newPage(); await login(p)
      await p.getByRole('button', { name: 'Toggle sidebar' }).tap()
      await p.getByRole('dialog', { name: 'Portal navigation' }).getByRole('link', { name: 'Deposit', exact: true }).tap()
      await p.getByRole('heading', { name: 'Deposit Funds' }).waitFor(); await noOverflow(p)
      await mobile.close()
    }
    console.log(name, 'deposit workflow passed')
  } finally { await browser.close() }
}
