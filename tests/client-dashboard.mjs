import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:5175'
const browserNames = process.argv.slice(3)
const checks = browserNames.length ? browserNames : ['chrome']
const out = '.tools/qa/client-dashboard'
mkdirSync(out, { recursive: true })
const capture = new URL(base).port
const demoPassword = '123456'

async function signIn(page, email, password = demoPassword) {
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
}

async function reaches(page, path) {
  await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === path)
}

async function at(page, path) {
  try { await page.goto(base + path, { waitUntil: 'domcontentloaded' }) }
  catch (error) {
    // On WebKit the SPA guard can replace the URL during initial navigation.
    if (!String(error).includes('interrupted by another navigation')) throw error
  }
}

async function noOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    accounts: document.querySelector('.portal-accounts')?.clientWidth ?? 0,
    table: document.querySelector('.portal-accounts table')?.getBoundingClientRect().width ?? 0,
  }))
  assert.ok(dimensions.content <= dimensions.width + 1, JSON.stringify(dimensions))
  assert.ok(dimensions.table <= dimensions.accounts + 1, JSON.stringify(dimensions))
}

async function pageFor(browser, options = {}) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  await page.route('https://**/*', (route) => route.abort())
  return page
}

for (const name of checks) {
  const engine = name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium
  const launch = engine === chromium ? { channel: name } : {}
  if (engine !== chromium && !existsSync(engine.executablePath())) {
    console.log(name, 'skipped, browser binary unavailable')
    continue
  }
  const browser = await engine.launch(launch)
  try {
    const page = await pageFor(browser, { viewport: { width: 1440, height: 960 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await at(page, '/')
    await page.getByRole('button', { name: 'Login', exact: true }).click()
    await signIn(page, 'client@foxnance.com', 'incorrect')
    await page.getByRole('alert').filter({ hasText: 'Unable to log in' }).waitFor()
    await signIn(page, 'client@foxnance.com')
    await reaches(page, '/client/dashboard')
    await page.getByRole('heading', { name: 'Welcome Back, John Doe!' }).waitFor()
    await page.getByText('$5,000.00', { exact: true }).waitFor()
    assert.equal(await page.getByText('$5,320.50', { exact: true }).count(), 1)
    assert.equal(await page.getByText('$4,820.50', { exact: true }).count(), 1)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByText('$5,000.00', { exact: true }).waitFor()
    const stateButton = page.getByRole('button', { name: 'Funds', exact: true })
    await stateButton.click()
    assert.equal(await stateButton.getAttribute('aria-expanded'), 'false')
    await page.getByRole('link', { name: 'Deposit', exact: true }).click()
    await reaches(page, '/client/funds/deposit')
    await page.getByRole('heading', { name: 'Deposit Funds', exact: true }).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { name: 'Deposit Funds', exact: true }).waitFor()
    await page.goBack({ waitUntil: 'domcontentloaded' })
    await reaches(page, '/client/dashboard')
    await page.goForward({ waitUntil: 'domcontentloaded' })
    await reaches(page, '/client/funds/deposit')
    await page.getByRole('link', { name: 'Back to dashboard', exact: true }).click()
    await page.getByRole('button', { name: '3M', exact: true }).click()
    const plot = page.getByRole('group', { name: 'Demo equity performance in USD, 3M' })
    await plot.waitFor()
    await plot.focus()
    await page.keyboard.press('Home')
    await plot.locator('.portal-chart-tooltip').waitFor()
    const before = await plot.locator('.portal-chart-tooltip').textContent()
    await page.keyboard.press('ArrowRight')
    assert.notEqual(await plot.locator('.portal-chart-tooltip').textContent(), before)
    await page.keyboard.press('Escape')
    await plot.locator('.portal-chart-tooltip').waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Demo Accounts (1)' }).click()
    await page.getByText('MT5-784565', { exact: true }).waitFor()
    await page.getByLabel('Actions for MT5-784565').click()
    await page.getByRole('link', { name: 'View account details' }).waitFor({ state: 'visible' })
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Live Accounts (2)' }).click()
    await page.getByLabel('Notifications, unread', { exact: true }).click()
    await page.locator('.notice-menu-list li').first().waitFor()
    await page.getByRole('button', { name: 'Mark all as read' }).click()
    await page.getByLabel('Notifications', { exact: true }).waitFor()
    await page.getByLabel('EN, Language, English').click()
    await page.getByText('English is currently available.').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Toggle sidebar' }).click()
    await page.locator('.portal-sidebar').waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Toggle sidebar' }).click()
    await page.locator('.portal-sidebar').waitFor({ state: 'visible' })

    const widths = name === 'chrome' ? [320, 375, 390, 540, 768, 821, 900, 1024, 1161, 1280, 1440, 1920, 2560] : [390, 768, 1440]
    await page.getByRole('button', { name: '1M', exact: true }).click()
    await page.getByRole('group', { name: 'Demo equity performance in USD, 1M' }).waitFor()
    for (const width of widths) {
      await page.setViewportSize({ width, height: 960 })
      await noOverflow(page)
      if (name === 'chrome' && [390, 768, 1440].includes(width)) {
        const screenshot = out + '/' + capture + '-' + width + '.png'
        await page.screenshot({ path: screenshot, fullPage: true })
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Toggle sidebar' }).click()
    const drawer = page.getByRole('dialog', { name: 'Portal navigation' })
    await drawer.waitFor()
    await drawer.getByRole('link', { name: 'Settings', exact: true }).click()
    await reaches(page, '/client/settings')
    await drawer.waitFor({ state: 'hidden' })
    await page.getByRole('link', { name: 'Back to dashboard', exact: true }).click()
    await page.getByText('$5,000.00', { exact: true }).waitFor()
    if (name === 'chrome') {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })), [])
      const performance = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0]
        return { responseMs: Math.round(nav.responseStart), firstPaintMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0) }
      })
      console.log(name, base, 'local timing after authenticated reload', performance)
    }
    await at(page, '/admin/dashboard')
    await page.getByRole('heading', { name: 'Access denied' }).waitFor()
    await page.getByRole('link', { name: 'Back to your dashboard' }).click()
    await reaches(page, '/client/dashboard')
    await page.getByLabel('JD profile menu', { exact: true }).click()
    await page.getByRole('button', { name: 'Log out' }).click()
    await reaches(page, '/sign-in')
    await at(page, '/client/dashboard')
    await reaches(page, '/sign-in')
    await page.getByRole('dialog', { name: 'Log in' }).waitFor()
    assert.deepEqual(errors, [])
    await page.context().close()

    for (const [email, route, title] of [
      ['superadmin', '/super-admin/dashboard', 'Super Admin Dashboard'],
      ['admin', '/admin/dashboard', 'Admin Dashboard'],
      ['sales', '/sales/dashboard', 'Sales & Marketing Dashboard'],
    ]) {
      const p = await pageFor(browser)
      await at(p, route)
      await reaches(p, '/sign-in')
      await signIn(p, email + '@foxnance.com')
      await reaches(p, route)
      await p.getByRole('heading', { name: title }).waitFor()
      await at(p, '/client/dashboard')
      await p.getByRole('heading', { name: 'Access denied' }).waitFor()
      await p.context().close()
    }

    if (name === 'chrome') {
      const touch = await pageFor(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, reducedMotion: 'reduce' })
      await at(touch, '/sign-in')
      await signIn(touch, 'client@foxnance.com')
      await touch.getByText('$5,000.00', { exact: true }).waitFor()
      const plot = touch.locator('.portal-chart-plot').first()
      await plot.tap({ position: { x: 20, y: 30 } })
      await plot.locator('[aria-live]').filter({ hasText: /Jan [1-5],/ }).waitFor({ state: 'attached' })
      await touch.getByRole('button', { name: 'Toggle sidebar' }).tap()
      await touch.getByRole('dialog', { name: 'Portal navigation' }).waitFor()
      await touch.keyboard.press('Escape')
      await noOverflow(touch)
      await touch.context().close()
    }
    if (name === 'chrome' && capture === '5175') {
      const fixture = await pageFor(browser)
      await fixture.route(/\/src\/dashboard\/demoServices\.ts(?:\?|$)/, async (route) => {
        const response = await route.fetch()
        const module = await response.text()
        const overrides = [
          'const originalSummary = demoServices.dashboard.summary;',
          'let failed = false;',
          'demoServices.dashboard.summary = (...args) => failed ? originalSummary(...args) : new Promise((_, reject) => setTimeout(() => { failed = true; reject(new Error("Test failure")); }, 400));',
          'demoServices.accounts.list = async () => ({ items: [] });',
          'demoServices.transactions.recent = async () => ({ items: [] });',
          'demoServices.dashboard.performance = async () => [];',
        ].join('\n')
        await route.fulfill({ response, body: module + '\n' + overrides })
      })
      await at(fixture, '/sign-in')
      await signIn(fixture, 'client@foxnance.com')
      await fixture.getByText('Loading demo data…', { exact: true }).waitFor()
      await fixture.getByText('This data couldn’t be loaded.', { exact: true }).waitFor()
      await fixture.getByRole('button', { name: 'Try again' }).click()
      await fixture.getByText('$5,000.00', { exact: true }).waitFor()
      await fixture.getByText('No live accounts to display.').waitFor()
      await fixture.getByText('No recent transactions.').waitFor()
      await fixture.getByText('No performance data for this range.').waitFor()
      await fixture.context().close()
      console.log(name, base, 'loading, empty, error and retry states passed')
    }
    console.log(name, base, 'portal flows passed')
  } finally {
    await browser.close()
  }
}
