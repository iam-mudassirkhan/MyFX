/* global process, console, navigator, window, localStorage, document, innerWidth */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const req = createRequire(resolve('.tools/package.json'))
process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('.tools/browsers')
const { chromium, firefox, webkit } = req('playwright-core')
const out = '.tools/qa/partner'
mkdirSync(out, { recursive: true })
const base = process.argv[2] || 'http://127.0.0.1:4258'
const name = process.argv[3] || 'chrome'
const browser = await (name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium).launch(
  ['chrome', 'msedge'].includes(name) ? { channel: name } : {},
)
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 950 },
    reducedMotion: 'reduce',
    hasTouch: name === 'chrome',
  })
  await page.route('https://**/*', (r) => r.abort())
  page.setDefaultTimeout(6500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (v) => (window.saved = v) } })
  })
  const goto = (path) => page.goto(base + path, { waitUntil: 'domcontentloaded' })
  const button = (name) => page.getByRole('button', { name, exact: true })
  await goto('/sign-in')
  await page.getByLabel('Email address').fill('client@foxnance.com')
  await page.getByLabel('Password', { exact: true }).fill('123456')
  await button('Log in').click()
  await page.waitForURL('**/client/dashboard')
  const financial = () =>
    page.evaluate(() => Object.entries(localStorage).filter(([k]) => /financial|account|kyc/.test(k)))
  const before = await financial()
  await page.locator('.portal-quick').getByText('IB Dashboard').click()
  const root = '/client/partner/'
  for (const path of ['dashboard', 'referral-links', 'referred-clients', 'commission-history', 'sub-affiliates']) {
    if (path !== 'dashboard') await goto(root + path)
    await page.locator('.ib h1').waitFor()
    assert.equal(
      await page.locator('.portal-sidebar .portal-nav-link[aria-current=page]').getAttribute('href'),
      root + path,
    )
    if (name === 'chrome') {
      await page.addScriptTag({ path: req.resolve('axe-core/axe.min.js') })
      const violations = await page.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target]),
      )
      if (violations.length) errors.push([path, violations])
      for (const width of [320, 390, 720, 768, 901, 1160, 1250, 2560, 1440]) {
        await page.setViewportSize({ width, height: 950 })
        await page.waitForTimeout(80)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (overflow > 1) errors.push([path, width, overflow])
        if ([390, 768, 1440].includes(width))
          await page.screenshot({ path: out + '/' + path + '-' + width + '.png', fullPage: true })
      }
    }
    if (path === 'dashboard') {
      await page.getByText('$1,793.25', { exact: true }).waitFor()
      await button('7D').click()
      await page.locator('.portal-chart-plot').press('ArrowLeft')
      await page.locator('.portal-chart-tooltip').waitFor()
      await page.getByLabel('Notifications, unread', { exact: true }).click()
      const notice = page.locator('.portal-notice-list li').filter({ hasText: 'Commission approved' }).first()
      await notice.getByText('View commission').click()
      await page.waitForURL('**/client/partner/commission-history/CM-8042')
      await page.locator('.ib h2').filter({ hasText: 'CM-8042' }).waitFor()
    } else if (path === 'referral-links') {
      await button('Share').first().click()
      await page.getByText('Link copied for sharing.').waitFor()
      assert.equal(await page.evaluate(() => window.saved), await page.locator('.ib code').first().textContent())
      await button('Copy code').click()
      assert.equal(await page.evaluate(() => window.saved), 'FX45678')
      await page.getByLabel('Campaign name').fill('Review')
      await button('Create demo link').click()
      await page.getByText('Review', { exact: true }).waitFor()
      await page.reload()
      await page.getByText('Review', { exact: true }).waitFor()
    } else {
      await button('Next').click()
      await button('Previous').click()
      await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption({ index: 1 })
      await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption({ index: 0 })
      const search = page.getByRole('searchbox')
      await search.fill('nonexistent')
      await page.getByText('No matching records.').waitFor()
      await search.fill('')
      if (path !== 'referred-clients') {
        const row = page.locator('.ib td a').first()
        const href = await row.getAttribute('href')
        await row.click()
        await page.waitForURL(base + href)
        await page.locator('.ib h2').waitFor()
        await page.goBack()
        await page.waitForURL(base + root + path)
        await page.goForward()
        await page.waitForURL(base + href)
        await page.reload()
        await page.locator('.ib h2').waitFor()
        await goto(root + path + '/unknown')
        await page.locator('.ib [role=alert]').waitFor()
      }
    }
    console.log(name, path, 'checked')
  }
  if (name === 'chrome') {
    await page.setViewportSize({ width: 390, height: 844 })
    await button('Toggle sidebar').tap()
    await page.getByRole('dialog').getByText('IB Dashboard', { exact: true }).tap()
    await page.locator('.ib-hero').waitFor()
    const key = await page.evaluate(() => Object.keys(localStorage).find((k) => k.includes('demo-partner')))
    await page.evaluate((k) => localStorage.setItem(k, 'broken'), key)
    await page.reload()
    await button('Try again').waitFor()
    await page.evaluate((k) => localStorage.removeItem(k), key)
    await button('Try again').click()
    await page.locator('.ib-hero').waitFor()
  }
  assert.deepEqual(await financial(), before)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
