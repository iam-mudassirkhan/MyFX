import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { createServer, preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const output = '.tools/qa'
mkdirSync(output, { recursive: true })
const dev = process.env.CONDITIONS_DEV === '1'
const server = process.env.BASE_URL ? null : dev
  ? await createServer({ server: { host: '127.0.0.1', port: 5175, strictPort: true } })
  : await preview({ preview: { host: '127.0.0.1', port: 4215, strictPort: true } })
if (dev && server) await server.listen()
const base = process.env.BASE_URL || (dev ? 'http://127.0.0.1:5175' : 'http://127.0.0.1:4215')
const route = '/accounts/trading-conditions'
const names = ['Spreads', 'Commissions', 'Swap charges', 'Execution', 'Trading hours', 'Margin call and stop out', 'Contract sizes']
const errors = []

async function layout(page) {
  return page.evaluate(() => {
    const issues = []
    if (document.documentElement.scrollWidth > innerWidth) issues.push('page overflow')
    for (const el of document.querySelectorAll('main h1, main h2, main p, .conditions-table th, .conditions-table td')) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) issues.push(el.textContent)
    }
    const table = document.querySelector('.conditions-table').getBoundingClientRect()
    const risk = document.querySelector('.conditions-risk').getBoundingClientRect()
    if (table.bottom > risk.top) issues.push('table/risk overlap')
    return issues
  })
}

async function verify(browser, engine, touch) {
  const context = await browser.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: touch,
    isMobile: touch && engine !== 'firefox',
    deviceScaleFactor: touch ? 3 : 1,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  const requests = []
  page.on('request', r => requests.push(r.url()))
  page.on('pageerror', e => errors.push([engine, e.message]))
  page.on('console', m => { if (m.type() === 'error') errors.push([engine, m.text()]) })
  page.on('response', r => { if (r.status() >= 400) errors.push([engine, r.status(), r.url()]) })
  try {
    await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.locator('h1').waitFor()
    await page.waitForFunction(() => document.title === 'Trading Conditions | Foxnance')
    assert.equal(await page.title(), 'Trading Conditions | Foxnance')
    assert.equal(await page.locator('h1').count(), 1)
    assert.match(await page.locator('h1').innerText(), /Clarity in every\s+trade\./)
    assert.deepEqual(await page.locator('.conditions-table tbody th').allTextContents(), names)
    assert.deepEqual(await page.locator('.conditions-table tbody td').allTextContents(), names.map(() => 'To be finalized'))
    assert.match(await page.locator('.conditions-risk').innerText(), /Leverage magnifies both potential losses and gains\. Terms are subject to final confirmation\./)
    await page.locator('.instrument-hero img').evaluate(i => i.decode())
    assert.equal(await page.locator('.instrument-hero img').evaluate(i => i.naturalWidth), 586)
    assert(!requests.some(url => url.includes('fox-hero.mp4')))
    const axe = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(axe.violations.map(v => v.id), [])

    if (!touch && engine === 'chrome') {
      const widths = process.env.CONDITIONS_QUICK === '1' ? [320, 390, 768, 1024, 1440, 2560] :
        [...new Set([...Array.from({ length: 244 }, (_, i) => Math.round(320 + i * 2240 / 243)),
          360, 375, 390, 412, 430, 540, 600, 768, 820, 1024, 1280, 1366, 1440, 1920])]
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 })
        assert.deepEqual(await layout(page), [], 'layout ' + width)
      }
      for (const width of [390, 768, 1366, 1440, 2560]) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
        await page.screenshot({ path: output + '/trading-conditions-' + width + '.png', fullPage: true })
      }
      await page.setViewportSize({ width: 1440, height: 900 })
      const table = page.locator('.conditions-table')
      const risk = page.locator('.conditions-risk-panel')
      await table.screenshot({ path: output + '/conditions-table-default.png' })
      await table.hover()
      await page.waitForTimeout(350)
      await page.mouse.move(1, 1)
      await table.hover({ position: { x: 30, y: 20 } })
      await page.waitForTimeout(200)
      assert.notEqual(await table.evaluate(el => getComputedStyle(el).transform), 'none')
      assert(await table.evaluate(el => 'tilting' in el.dataset))
      assert(await table.evaluate(el => !!el.style.getPropertyValue('--spot-x')))
      await table.screenshot({ path: output + '/conditions-table-hover.png' })
      await page.locator('.conditions-table tbody tr').first().hover()
      await page.waitForTimeout(260)
      await table.screenshot({ path: output + '/conditions-row-hover.png' })
      await risk.scrollIntoViewIfNeeded()
      await page.mouse.move(1, 1)
      await risk.screenshot({ path: output + '/conditions-risk-default.png' })
      await risk.hover()
      await page.waitForTimeout(350)
      assert.notEqual(await risk.evaluate(el => getComputedStyle(el).transform), 'none')
      assert(await risk.evaluate(el => 'tilting' in el.dataset))
      await risk.screenshot({ path: output + '/conditions-risk-hover.png' })
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await page.getByRole('button', { name: 'Accounts', exact: true }).hover()
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Trading conditions', exact: true }).waitFor()
      await page.waitForTimeout(250)
      await page.screenshot({ path: output + '/conditions-accounts-dropdown.png' })
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (!touch) {
      await page.locator('.conditions-risk-panel').hover()
      assert.equal(await page.locator('.conditions-risk-panel').evaluate(el => getComputedStyle(el).transform), 'none')
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    if (!touch) {
      const accounts = page.getByRole('button', { name: 'Accounts', exact: true })
      await accounts.focus()
      await accounts.press('Escape')
      await accounts.press('Enter')
      assert.equal(await accounts.getAttribute('aria-expanded'), 'true')
      await accounts.press('Escape')
      assert.equal(await accounts.getAttribute('aria-expanded'), 'false')
    }
    for (const [width, height] of [[320, 700], [390, 844], [844, 390], [768, 1024], [1024, 768]]) {
      await page.setViewportSize({ width, height })
      assert.deepEqual(await layout(page), [], 'orientation ' + width)
    }
    await page.setViewportSize(touch ? { width: 390, height: 844 } : { width: 1440, height: 900 })
    if (touch) await page.getByRole('button', { name: 'Open menu' }).click()
    const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
    await nav.getByRole('button', { name: 'Accounts', exact: true }).click()
    const link = nav.getByRole('link', { name: 'Trading conditions', exact: true })
    assert.equal(await link.getAttribute('aria-current'), 'page')
    await link.click()
    if (touch) assert.equal(await page.getByRole('dialog').count(), 0)
    await page.getByRole('link', { name: 'Compare accounts', exact: true }).click()
    await page.waitForURL('**/accounts/compare')
    await page.goBack()
    await page.waitForURL('**/accounts/trading-conditions')
    await page.goForward()
    await page.waitForURL('**/accounts/compare')
    await page.goBack()
    await page.getByRole('contentinfo').getByRole('link', { name: 'Trading conditions', exact: true }).click()
    await page.waitForURL('**/accounts/trading-conditions')
    await page.evaluate(() => {
      const nodes = [...document.querySelectorAll('main h1,main h2,main p,main th,main td')]
      const sizes = nodes.map(n => parseFloat(getComputedStyle(n).fontSize))
      nodes.forEach((n, i) => { n.style.fontSize = sizes[i] * 1.25 + 'px' })
    })
    assert.deepEqual(await layout(page), [], 'enlarged text')
    console.log(engine, touch ? 'touch' : 'desktop', 'passed')
  } finally {
    await context.close()
  }
}

try {
  for (const [engine, type, options] of [
    ['chrome', chromium, { channel: 'chrome' }],
    ['edge', chromium, { channel: 'msedge' }],
    ['firefox', firefox, {}],
    ['webkit', webkit, {}],
  ]) {
    if (process.env.CONDITIONS_ENGINE && process.env.CONDITIONS_ENGINE !== engine) continue
    const browser = await type.launch(options)
    try {
      await verify(browser, engine, false)
      await verify(browser, engine, true)
    } finally { await browser.close() }
  }
  assert.deepEqual(errors, [])
} finally {
  await server?.close()
}
