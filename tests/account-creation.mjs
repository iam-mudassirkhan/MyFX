import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:4180'
const names = process.argv.slice(3)
const root = '/client/trading-accounts'
const out = '.tools/qa/account-creation'
mkdirSync(out, { recursive: true })

async function signIn(page, email = 'client@foxnance.com') {
  await page.goto(base + '/sign-in')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
}
async function reaches(page, path) {
  await page.waitForURL((url) => url.pathname === path)
}
async function configure(page) {
  await page.getByRole('heading', { name: 'Open Trading Account' }).waitFor()
}
async function noOverflow(page) {
  const size = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth])
  assert.ok(size[1] <= size[0] + 1, JSON.stringify(size))
}

for (const name of names.length ? names : ['chrome']) {
  const engine = name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium
  if (engine !== chromium && !existsSync(engine.executablePath())) {
    console.log(name, 'skipped, browser binary unavailable'); continue
  }
  const browser = await engine.launch(engine === chromium ? { channel: name } : {})
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })
    const page = await context.newPage()
    await page.route('https://**/*', (route) => route.abort())
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await signIn(page)
    await reaches(page, '/client/dashboard')
    await page.getByText('Total Balance', { exact: true }).waitFor()
    const originalBalance = await page.locator('.portal-stat').first().locator('dd').innerText()
    const sidebar = page.getByRole('navigation', { name: 'Portal navigation' })
    await page.locator('.portal-promotion').getByRole('link', { name: 'Open Live Account' }).click()
    await reaches(page, root + '/open-live'); await configure(page)
    await page.reload(); await configure(page)
    await page.goto(base + '/client/accounts/open-live'); await configure(page)
    await sidebar.getByRole('link', { name: 'Open Live Account' }).first().click()
    await reaches(page, root + '/open-live'); await configure(page)
    assert.equal(await sidebar.getByRole('link', { name: 'Open Live Account' }).first().getAttribute('aria-current'), 'page')
    await sidebar.getByRole('link', { name: 'Open Demo Account' }).click()
    await reaches(page, root + '/open-demo'); await configure(page)
    await page.getByRole('link', { name: 'Live Account', exact: true }).click()
    await reaches(page, root + '/open-live'); await configure(page)
    await page.getByRole('link', { name: 'Dashboard', exact: true }).first().click()
    await reaches(page, '/client/dashboard')
    await page.getByRole('link', { name: 'Open Account', exact: true }).click()
    await reaches(page, root + '/open-live'); await configure(page)
    await page.getByRole('link', { name: 'My Trading Accounts', exact: true }).click()
    await reaches(page, root)
    await page.getByRole('link', { name: 'Open Live Account' }).first().click()
    await reaches(page, root + '/open-live'); await configure(page)
    await page.goBack(); await reaches(page, root)
    await page.getByRole('link', { name: 'Open Demo Account' }).first().click()
    await reaches(page, root + '/open-demo'); await configure(page)
    await page.getByRole('radio', { name: 'Fox Raw' }).check()
    await page.getByLabel('Virtual starting balance').selectOption('5000000')
    await page.getByLabel('Leverage preference').selectOption('1:200')
    await page.getByRole('button', { name: 'Review request' }).click()
    await page.getByRole('heading', { name: 'Review account request' }).waitFor()
    await page.getByText('$50,000.00', { exact: true }).waitFor()
    await page.goBack(); await configure(page)
    assert.equal(await page.getByRole('radio', { name: 'Fox Raw' }).isChecked(), true)
    await page.goForward()
    await page.getByRole('heading', { name: 'Review account request' }).waitFor()
    await page.getByRole('button', { name: 'Confirm demo account' }).click()
    await page.getByRole('heading', { name: 'Frontend demo account created' }).waitFor()
    if (name === 'chrome') await page.screenshot({ path: out + '/demo-confirmation-1440.png', fullPage: true })
    await page.getByRole('link', { name: 'View Account Details' }).click()
    await page.getByText(/^SIM-D-/).first().waitFor()
    const demoUrl = page.url()
    await page.reload()
    await page.getByText(/^SIM-D-/).first().waitFor()
    await page.getByRole('link', { name: 'Back to My Trading Accounts' }).click()
    await reaches(page, root)
    await page.getByRole('button', { name: 'Demo Accounts (2)' }).click()
    await page.getByRole('link', { name: /^SIM-D-/ }).waitFor()
    let secondTab
    if (name === 'chrome') {
      secondTab = await context.newPage()
      await signIn(secondTab)
      await reaches(secondTab, '/client/dashboard')
      await secondTab.goto(base + root)
      await secondTab.getByRole('button', { name: 'Live Accounts (2)' }).waitFor()
    }
    await page.getByRole('link', { name: 'Open Live Account' }).first().click()
    await configure(page)
    await page.getByRole('radio', { name: 'Fox Prime' }).check()
    await page.getByRole('button', { name: 'Review request' }).click()
    await page.getByRole('button', { name: 'Confirm request' }).click()
    await page.getByRole('heading', { name: 'Simulated live request submitted' }).waitFor()
    if (name === 'chrome') await page.screenshot({ path: out + '/live-confirmation-1440.png', fullPage: true })
    await page.getByRole('link', { name: 'View Account Details' }).click()
    await page.getByText(/^SIM-L-/).first().waitFor()
    await page.getByText('$0.00', { exact: true }).first().waitFor()
    await page.getByRole('link', { name: 'Back to My Trading Accounts' }).click()
    await page.getByRole('button', { name: 'Live Accounts (3)' }).waitFor()
    if (secondTab) {
      await secondTab.getByRole('button', { name: 'Live Accounts (3)' }).waitFor()
      await secondTab.close()
    }
    await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click()
    await reaches(page, '/client/dashboard')
    await page.getByText('Total Balance', { exact: true }).waitFor()
    assert.equal(await page.locator('.portal-stat').first().locator('dd').innerText(), originalBalance)
    await page.getByRole('button', { name: 'Live Accounts (3)' }).waitFor()
    await page.getByRole('button', { name: 'Demo Accounts (2)' }).click()
    await page.getByRole('link', { name: /^SIM-D-/ }).waitFor()
    await page.goto(demoUrl); await page.getByText(/^SIM-D-/).first().waitFor()
    await sidebar.getByRole('link', { name: 'Open Demo Account' }).click()
    await configure(page)
    if (name === 'chrome') {
      for (const width of [320, 375, 390, 540, 768, 900, 1024, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: 960 }); await noOverflow(page)
        if ([390, 768, 1440].includes(width)) await page.screenshot({ path: out + '/configure-' + width + '.png', fullPage: true })
      }
      await page.setViewportSize({ width: 1440, height: 960 })
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(axe.violations.map((v) => v.id), [])
      await page.getByRole('radio', { name: 'Fox Start' }).focus()
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.getByRole('radio', { name: 'Fox Edge' }).isChecked(), true)
      await page.getByRole('button', { name: 'Review request' }).click()
      await page.screenshot({ path: out + '/review-1440.png', fullPage: true })
    }
    assert.deepEqual(errors, [])
    await context.close()
    if (name === 'chrome') {
      const mobile = await browser.newContext({ viewport: { width: 320, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, reducedMotion: 'reduce' })
      const touch = await mobile.newPage()
      await signIn(touch); await reaches(touch, '/client/dashboard')
      await touch.getByRole('button', { name: 'Toggle sidebar' }).tap()
      await touch.getByRole('dialog', { name: 'Portal navigation' }).getByRole('link', { name: 'Open Demo Account' }).tap()
      await configure(touch); await noOverflow(touch)
      await touch.getByRole('radio', { name: 'Fox Edge' }).tap()
      await touch.getByRole('button', { name: 'Review request' }).tap()
      await touch.getByRole('button', { name: 'Confirm demo account' }).tap()
      await touch.getByRole('heading', { name: 'Frontend demo account created' }).waitFor()
      await mobile.close()
    }
    const other = await browser.newPage()
    await signIn(other, 'admin@foxnance.com'); await reaches(other, '/admin/dashboard')
    await other.goto(base + root + '/open-live')
    await other.getByRole('heading', { name: 'Access denied' }).waitFor()
    await other.close()
    console.log(name, 'account creation navigation, persistence and synchronization passed')
  } finally { await browser.close() }
}
