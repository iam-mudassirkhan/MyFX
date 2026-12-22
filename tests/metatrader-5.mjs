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
const dev = process.env.MT5_DEV === '1'
const server = process.env.BASE_URL ? null : dev
  ? await createServer({ cacheDir: path.resolve('.tools/mt5-test-vite-cache'), server: { host: '127.0.0.1', port: 5179, strictPort: true } })
  : await preview({ preview: { host: '127.0.0.1', port: 4219, strictPort: true } })
if (dev && server) await server.listen()
const base = process.env.BASE_URL || (dev ? 'http://127.0.0.1:5179' : 'http://127.0.0.1:4219')
const route = '/platforms/metatrader-5'
const issues = []

async function layout(page) {
  return page.evaluate(() => {
    const found = []
    if (document.documentElement.scrollWidth > innerWidth) found.push('page overflow')
    for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main a')) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) found.push(el.textContent)
    }
    const art = document.querySelector('.platform-experience-art').getBoundingClientRect()
    const copy = document.querySelector('.platform-experience-copy').getBoundingClientRect()
    if (art.right > copy.left + 1 && art.bottom > copy.top + 1) found.push('card overlap')
    return found
  })
}

async function verify(browser, engine, touch) {
  const context = await browser.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: touch, isMobile: touch && engine !== 'firefox', deviceScaleFactor: touch ? 3 : 1,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(30000)
  const requests = []
  page.on('request', req => requests.push(req.url()))
  page.on('pageerror', error => issues.push([engine, error.message]))
  page.on('console', msg => { if (msg.type() === 'error') issues.push([engine, msg.text()]) })
  page.on('response', response => { if (response.status() >= 400) issues.push([engine, response.status(), response.url()]) })
  const nav = () => page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
  async function menu() {
    if (touch) {
      await page.getByRole('button', { name: 'Open menu' }).tap()
      await nav().getByRole('button', { name: 'Platforms', exact: true }).tap()
    } else {
      await page.mouse.move(0, 0)
      await nav().getByRole('button', { name: 'Platforms', exact: true }).hover()
    }
  }
  async function activate(locator) { if (touch) await locator.tap(); else await locator.click() }
  try {
    await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: dev ? 120000 : 30000 })
    await page.reload({ waitUntil: 'domcontentloaded', timeout: dev ? 120000 : 30000 })
    await page.waitForFunction(() => document.title === 'MetaTrader 5 | Foxnance')
    assert.equal(await page.locator('h1').count(), 1)
    assert.match(await page.locator('h1').innerText(), /MetaTrader 5\s+Trade your way\./)
    assert.equal(await page.locator('.platform-experience h3').innerText(), 'MetaTrader 5')
    const images = page.locator('main img')
    assert.equal(await images.count(), 2)
    for (const img of await images.all()) {
      await img.evaluate(i => { i.loading = 'eager'; return i.decode() })
      assert.deepEqual(await img.evaluate(i => [i.naturalWidth, i.naturalHeight]), [600, 420])
      assert.match(await img.getAttribute('src'), /\/home-icons\/mt5-desktop\.webp$/)
    }
    assert(!requests.some(url => /fox-hero|webtrader-devices/.test(url)))
    assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id), [])
    if (!touch && engine === 'chrome') {
      const widths = process.env.MT5_QUICK === '1' ? [320, 390, 768, 1024, 1440, 2560] :
        [...new Set([...Array.from({ length: 244 }, (_, i) => Math.round(320 + i * 2240 / 243)),
          360, 375, 390, 412, 430, 540, 600, 768, 820, 1024, 1280, 1366, 1440, 1920])]
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 })
        assert.deepEqual(await layout(page), [], 'layout ' + width)
      }
      for (const width of [390, 768, 1366, 1440, 2560]) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
        await page.screenshot({ path: `${output}/metatrader-5-${width}.png`, fullPage: true })
      }
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.locator('.instrument-hero').screenshot({ path: `${output}/mt5-hero.png` })
      await page.locator('#platform-access').screenshot({ path: `${output}/mt5-platform-access.png` })
      const card = page.locator('.platform-experience')
      await card.screenshot({ path: `${output}/mt5-card-default.png` })
      await card.hover({ position: { x: 80, y: 60 } })
      await page.waitForTimeout(350)
      assert.notEqual(await card.evaluate(el => getComputedStyle(el).transform), 'none')
      assert(await card.evaluate(el => !!el.style.getPropertyValue('--spot-x')))
      await card.screenshot({ path: `${output}/mt5-card-hover.png` })
      await menu()
      await page.waitForTimeout(250)
      await page.screenshot({ path: `${output}/mt5-platforms-dropdown.png` })
      await page.keyboard.press('Escape')
    }
    if (touch && engine === 'chrome') {
      await page.locator('.platform-experience').screenshot({ path: `${output}/mt5-mobile-card.png` })
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (!touch) {
      const card = page.locator('.platform-experience')
      await card.hover()
      assert.equal(await card.evaluate(el => getComputedStyle(el).transform), 'none')
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const [width, height] of [[320, 700], [844, 390], [768, 1024], [1024, 768]]) {
      await page.setViewportSize({ width, height })
      assert.deepEqual(await layout(page), [], 'orientation ' + width)
    }
    await page.setViewportSize(touch ? { width: 390, height: 844 } : { width: 1440, height: 900 })
    await menu()
    const mt5 = nav().getByRole('link', { name: 'MetaTrader 5', exact: true })
    assert.equal(await mt5.getAttribute('aria-current'), 'page')
    assert.equal(await nav().getByRole('button', { name: 'Platforms', exact: true }).getAttribute('aria-current'), 'location')
    await activate(mt5)
    assert.equal(await page.locator('dialog[open]').count(), 0)
    if (!touch) {
      const trigger = nav().getByRole('button', { name: 'Platforms', exact: true })
      await trigger.press('ArrowDown')
      await page.waitForFunction(() => document.activeElement?.textContent === 'Platforms overview')
      await page.keyboard.press('Escape')
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
      await page.mouse.move(0, 0)
      await trigger.hover()
      const box = await page.locator('.fx-options').boundingBox()
      await page.mouse.move(box.x + 15, box.y + 15, { steps: 4 })
      await page.waitForTimeout(250)
      assert.equal(await page.locator('.fx-options').count(), 1)
      await page.locator('h1').click()
      assert.equal(await page.locator('.fx-options').count(), 0)
      await page.mouse.move(0, 0)
      await trigger.hover()
      await page.mouse.move(0, 0)
      await page.locator('.fx-options').waitFor({ state: 'detached' })
    }
    await activate(page.getByRole('link', { name: 'Platform information', exact: true }))
    assert.equal(new URL(page.url()).hash, '#platform-access')
    await activate(page.getByRole('link', { name: 'Compare accounts', exact: true }))
    await page.waitForURL('**/accounts/compare')
    await page.goBack()
    await page.waitForURL('**/platforms/metatrader-5#platform-access')
    await page.goForward()
    await page.waitForURL('**/accounts/compare')
    await page.goBack()
    await activate(page.getByRole('link', { name: 'Explore accounts', exact: true }))
    await page.waitForURL('**/#accounts')
    await page.locator('header .fx-logo').click()
    await page.getByRole('link', { name: 'Explore MT5', exact: true }).click()
    await page.waitForURL('**' + route)
    await page.goBack()
    await menu()
    await activate(nav().getByRole('link', { name: 'MetaTrader 5', exact: true }))
    await page.waitForURL('**' + route)
    await page.evaluate(() => {
      const nodes = [...document.querySelectorAll('main h1,main h2,main h3,main p')]
      const sizes = nodes.map(n => parseFloat(getComputedStyle(n).fontSize))
      nodes.forEach((n, i) => { n.style.fontSize = sizes[i] * 1.25 + 'px' })
    })
    assert.deepEqual(await layout(page), [], 'enlarged text')
    console.log(engine, touch ? 'touch' : 'desktop', 'passed')
  } finally { await context.close() }
}

try {
  for (const [engine, type, options] of [
    ['chrome', chromium, { channel: 'chrome' }], ['edge', chromium, { channel: 'msedge' }],
    ['firefox', firefox, {}], ['webkit', webkit, {}],
  ]) {
    if (process.env.MT5_ENGINE && process.env.MT5_ENGINE !== engine) continue
    const browser = await type.launch(options)
    try { await verify(browser, engine, false); await verify(browser, engine, true) }
    finally { await browser.close() }
  }
  assert.deepEqual(issues, [])
} finally { await server?.close() }
