import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:5175'
const names = process.argv.slice(3)
const out = '.tools/qa/trading-accounts'
mkdirSync(out, { recursive: true })
const root = '/client/trading-accounts'

async function signIn(page, email = 'client@foxnance.com') {
  await page.goto(base + '/sign-in', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
}
async function reaches(page, path) {
  await page.waitForFunction((expected) => location.pathname === expected, path)
}
async function noOverflow(page) {
  const d = await page.evaluate(() => ({ width: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }))
  assert.ok(d.content <= d.width + 1, JSON.stringify(d))
}
for (const name of names.length ? names : ['chrome']) {
  const engine = name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium
  if (engine !== chromium && !existsSync(engine.executablePath())) { console.log(name, 'skipped: binary unavailable'); continue }
  const browser = await engine.launch(engine === chromium ? { channel: name } : {})
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, permissions: name === 'chrome' ? ['clipboard-read', 'clipboard-write'] : [] })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('https://**/*', (route) => route.abort())
    await signIn(page)
    await reaches(page, '/client/dashboard')
    await page.getByText('$5,000.00', { exact: true }).waitFor()
    await page.getByRole('link', { name: 'MT5-784563', exact: true }).click()
    await reaches(page, root + '/live-prime')
    await page.getByRole('heading', { name: 'MT5-784563' }).waitFor()
    await page.goBack()
    await reaches(page, '/client/dashboard')
    await page.getByRole('link', { name: 'My Accounts', exact: true }).click()
    await reaches(page, root)
    await page.getByRole('link', { name: 'Dashboard', exact: true }).last().click()
    await reaches(page, '/client/dashboard')
    await page.getByRole('link', { name: 'View All Accounts' }).click()
    await reaches(page, root)
    await page.getByRole('heading', { name: 'My Trading Accounts' }).waitFor()
    await page.getByText('$5,320.50', { exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Live Accounts (2)' }).count(), 1)
    await page.getByRole('button', { name: 'Demo Accounts (1)' }).click()
    await page.getByText('$10,000.00', { exact: true }).first().waitFor()
    assert.equal(await page.getByText('MT5-784563', { exact: true }).count(), 0)
    await page.getByLabel('Actions for MT5-784565').click()
    assert.equal(await page.getByRole('link', { name: 'Deposit funds' }).count(), 0)
    await page.getByRole('link', { name: 'View account details' }).click()
    await reaches(page, root + '/demo-start')
    await page.getByRole('heading', { name: 'MT5-784565' }).waitFor()
    assert.equal(await page.getByRole('link', { name: 'Deposit funds' }).count(), 0)
    await page.goBack()
    await reaches(page, root)
    await page.getByRole('button', { name: 'Live Accounts (2)' }).click()
    await page.getByPlaceholder('Search accounts').fill('Prime')
    assert.equal(await page.getByRole('rowheader', { name: 'MT5-784563' }).count(), 1)
    await page.getByPlaceholder('Search accounts').fill('no-match')
    await page.getByText('No accounts match your filters.').waitFor()
    await page.getByPlaceholder('Search accounts').fill('')
    await page.getByLabel('Status', { exact: true }).selectOption('pending')
    await page.getByText('No accounts match your filters.').waitFor()
    await page.getByLabel('Status', { exact: true }).selectOption('all')
    await page.getByLabel('Sort by').selectOption('Balance')
    await page.getByRole('button', { name: 'Ascending, sort descending' }).click()
    assert.equal(await page.getByRole('rowheader').first().innerText(), 'MT5-784563')
    await page.getByLabel('Actions for MT5-784563').click()
    await page.getByRole('link', { name: 'Deposit funds' }).click()
    await reaches(page, '/client/funds/deposit')
    assert.equal(new URL(page.url()).searchParams.get('accountId'), 'live-prime')
    await page.goBack()
    await reaches(page, root)
    await page.getByRole('link', { name: 'MT5-784563', exact: true }).click()
    await reaches(page, root + '/live-prime')
    await page.getByRole('heading', { name: 'Financial Information' }).waitFor()
    await page.getByText('$3,820.50', { exact: true }).first().waitFor()
    await page.getByRole('button', { name: 'Copy account number' }).click()
    if (name === 'chrome') {
      await page.getByText('Account number copied.').waitFor()
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'MT5-784563')
    }
    await page.getByRole('button', { name: '3M', exact: true }).click()
    await page.getByRole('group', { name: 'Demo equity performance in USD, 3M' }).waitFor()
    await page.getByRole('link', { name: 'Platform information' }).click()
    await reaches(page, root + '/live-prime/platform')
    await page.getByRole('heading', { name: 'Platform information' }).waitFor()
    await page.getByRole('link', { name: 'Back to account details' }).click()
    await reaches(page, root + '/live-prime')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { name: 'MT5-784563' }).waitFor()
    await page.goBack()
    await page.goForward()
    await page.getByRole('heading', { name: 'MT5-784563' }).waitFor()
    if (base.includes(':5175')) {
      const isolation = await page.evaluate(async () => {
        const modulePath = '/src/dashboard/demoServices.ts'
        const { demoServices } = await import(modulePath)
        const signal = new AbortController().signal
        const [foreign, performance] = await Promise.all([
          demoServices.accounts.detail('demo-client', 'other-client-account', signal),
          demoServices.accounts.performance('demo-client', 'other-client-account', '1M', signal),
        ])
        return [foreign, performance]
      })
      assert.deepEqual(isolation, [null, null])
    }
    await page.goto(base + root + '/other-client-account')
    await page.getByRole('heading', { name: 'Account not found' }).waitFor()
    await page.goto(base + root + '/missing')
    await page.getByRole('heading', { name: 'Account not found' }).waitFor()
    await page.getByRole('link', { name: 'Back to My Trading Accounts' }).click()
    await reaches(page, root)
    await page.getByRole('link', { name: 'Open Live Account' }).first().click()
    await reaches(page, root + '/open-live')
    await page.getByRole('heading', { name: 'Open Trading Account' }).waitFor()
    await page.goBack()
    await reaches(page, root)
    if (name === 'chrome') {
      for (const width of [320, 375, 390, 540, 768, 900, 1024, 1250, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: 960 })
        await noOverflow(page)
        if ([320, 390, 1440].includes(width)) {
          await page.getByLabel('Actions for MT5-784563').click()
          await noOverflow(page)
          await page.keyboard.press('Escape')
        }
        if ([390, 768, 1440].includes(width)) await page.screenshot({ path: out + '/' + new URL(base).port + '-list-' + width + '.png', fullPage: true })
      }
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(violations.map(({ id }) => id), [])
      await page.goto(base + root + '/live-prime')
      await page.getByRole('heading', { name: 'MT5-784563' }).waitFor()
      const detailAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(detailAxe.violations.map(({ id }) => id), [])
      for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 })
        await noOverflow(page)
        await page.screenshot({ path: out + '/' + new URL(base).port + '-detail-' + width + '.png', fullPage: true })
      }
    }
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.getByRole('button', { name: 'Toggle sidebar' }).click()
    await page.getByRole('button', { name: 'Toggle sidebar' }).click()
    assert.deepEqual(errors, [])
    await context.close()
    if (name === 'chrome') {
      const mobile = await browser.newContext({ viewport: { width: 320, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, reducedMotion: 'reduce' })
      const touch = await mobile.newPage()
      await signIn(touch)
      await reaches(touch, '/client/dashboard')
      await touch.getByRole('button', { name: 'Toggle sidebar' }).tap()
      const drawer = touch.getByRole('dialog', { name: 'Portal navigation' })
      await drawer.getByRole('link', { name: 'My Accounts' }).tap()
      await reaches(touch, root)
      await touch.getByLabel('Actions for MT5-784563').tap()
      await noOverflow(touch)
      await touch.getByRole('link', { name: 'View account details' }).tap()
      await reaches(touch, root + '/live-prime')
      await touch.getByRole('heading', { name: 'MT5-784563' }).waitFor()
      await noOverflow(touch)
      await mobile.close()
    }
    const other = await browser.newPage()
    await signIn(other, 'admin@foxnance.com')
    await reaches(other, '/admin/dashboard')
    await other.goto(base + root + '/live-prime')
    await other.getByRole('heading', { name: 'Access denied' }).waitFor()
    await other.close()
    if (name === 'chrome' && base.includes(':5175')) {
      const fixture = await browser.newPage()
      await fixture.route(/\/src\/dashboard\/demoServices\.ts(?:\?|$)/, async (route) => {
        const response = await route.fetch()
        const body = await response.text()
        await route.fulfill({ response, body: body + '\nconst originalDetail = demoServices.accounts.detail; let failedDetail = false; demoServices.accounts.detail = (...args) => failedDetail ? originalDetail(...args) : new Promise((_, reject) => setTimeout(() => { failedDetail = true; reject(new Error("fixture")); }, 400));' })
      })
      await signIn(fixture)
      await reaches(fixture, '/client/dashboard')
      await fixture.goto(base + root + '/live-prime')
      await fixture.getByText('Loading demo data…').first().waitFor()
      await fixture.getByRole('alert', { name: '' }).filter({ hasText: 'This data couldn’t be loaded.' }).waitFor()
      await fixture.getByRole('button', { name: 'Try again' }).click()
      await fixture.getByRole('heading', { name: 'MT5-784563' }).waitFor()
      await fixture.close()
    }
    console.log(name, base, 'trading account flows passed')
  } finally { await browser.close() }
}
