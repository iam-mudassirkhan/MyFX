import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const out = '.tools/qa'
mkdirSync(out, { recursive: true })
export async function testInstrument({
  port,
  name,
  navigationName = name,
  slug,
  symbols,
  description,
  meta,
  artwork,
  alternate,
  title,
  mobileWidths = [320, 375, 390],
  desktopWidths = [1920, 1024, 768, 1440],
}) {
  const home = 'http://127.0.0.1:' + port + '/'
  const instrument = home + 'markets/' + slug
  const errors = []

  async function verify(browser, mobile) {
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: mobile ? 'reduce' : 'no-preference',
    })
    const p = await context.newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror', (err) => errors.push(err.message))
    p.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    p.on('response', (response) => {
      if (response.status() >= 400) errors.push([response.url(), response.status()])
    })
    const requests = []
    p.on('request', (req) => requests.push(req.url()))
    await p.goto(instrument)
    await p.locator('.instrument-hero img').evaluate((i) => i.decode())
    await p.reload()
    await p.locator('.instrument-hero img').evaluate((i) => i.decode())
    await p.waitForTimeout(500)
    assert.equal(await p.locator('video').count(), 0)
    assert.deepEqual(
      requests.filter((url) => url.includes('fox-hero')),
      [],
    )
    if (title) assert.equal(await p.title(), title)
    else assert((await p.title()).startsWith(name + ' |'))
    assert.equal(await p.locator('h1').innerText(), name + '\nTrade globally.')
    assert.equal(await p.locator('.instrument-hero p').innerText(), description)
    assert.equal(
      await p.locator('.instrument-hero img').getAttribute('src'),
      '/foxnance/' + artwork,
    )
    assert.equal(await p.locator('figcaption strong').textContent(), symbols[0])
    assert.equal(
      await p.locator('figure svg').getAttribute('aria-label'),
      symbols[0] + ' illustrative candlestick chart',
    )
    assert.equal(
      await p.locator('#chart .fx-sub').textContent(),
      'Illustrative chart — not live market data.',
    )
    assert.equal(await p.locator('figcaption span').innerText(), 'Illustrative chart')
    assert.match(await p.locator('meta[name="description"]').getAttribute('content'), meta)
    assert.match(await p.locator('meta[name="robots"]').getAttribute('content'), /noindex/)
    assert.equal(await p.locator('h1').count(), 1)
    assert.equal(await p.locator('header,footer').count(), 2)
    assert.deepEqual(await p.locator('tbody th').allTextContents(), symbols)
    assert.deepEqual(
      await p.locator('tbody td:last-child').allTextContents(),
      Array(symbols.length).fill('Pending confirmation'),
    )
    assert.deepEqual(
      await p.locator('tbody td:first-of-type').allTextContents(),
      symbols.map(() => name),
    )
    assert.equal(await p.locator('figure svg rect').count(), 35)
    const chart = await p.locator('figure').innerHTML()
    const scan = await new AxeBuilder({ page: p }).analyze()
    for (const v of scan.violations)
      errors.push([v.id, v.nodes.map((n) => n.target), v.nodes[0].failureSummary])
    for (const width of mobile ? mobileWidths : desktopWidths) {
      await p.setViewportSize({ width, height: mobile ? 844 : 900 })
      const problems = await p.evaluate(() => {
        const img = document.querySelector('.instrument-hero img')
        const { width: w, height: h } = img.getBoundingClientRect()
        const issues = [
          ...document.querySelectorAll('th,td,h1,h2,figure,nav,table,main,figcaption'),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.tagName)
        if (document.documentElement.scrollWidth > innerWidth) issues.push('page overflow')
        if (img.naturalWidth !== 600 || Math.abs(w / h - 586 / 370) > 0.01) issues.push('artwork')
        return issues
      })
      console.log(name, 'layout', width, problems)
      assert.deepEqual(problems, [])
      await p.screenshot({ path: out + '/' + slug + '-' + width + '.png', fullPage: true })
    }
    if (!mobile) {
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      for (const selector of ['.instrument-table', '.instrument-chart']) {
        const panel = p.locator(selector)
        await panel.scrollIntoViewIfNeeded()
        await panel.hover({ position: { x: 40, y: 20 } })
        await p.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tilting'), selector)
        await p.waitForTimeout(150)
        assert.notEqual(await panel.evaluate((el) => getComputedStyle(el).transform), 'none')
        assert(await panel.evaluate((el) => !!el.style.getPropertyValue('--spot-x')))
      }
      await p.emulateMedia({ reducedMotion: 'reduce' })
      assert.equal(await p.locator('.instrument-chart').evaluate((el) => getComputedStyle(el).transform), 'none')
      await p.emulateMedia({ reducedMotion: 'no-preference' })
    }
    if (mobile) {
      await p.setViewportSize({ width: 320, height: 700 })
      const headerFits = await p.locator('header .fx-wrap').evaluate((header) => {
        // Exercise enlarged text independently of the viewport and the user's browser defaults.
        const buttons = header.querySelectorAll('button:not(.fx-toggle)')
        for (const button of buttons) {
          button.style.fontSize = parseFloat(getComputedStyle(button).fontSize) * 1.25 + 'px'
        }
        const menu = header.querySelector('.fx-toggle').getBoundingClientRect()
        const fits =
          header.scrollWidth <= header.clientWidth + 1 && menu.width >= 44 && menu.height >= 44
        for (const button of buttons) button.style.removeProperty('font-size')
        return fits
      })
      assert(headerFits, 'Mobile controls must fit with 125% text')
      await p.setViewportSize({ width: 390, height: 844 })
    }
    await p.evaluate(() => {
      window.instrumentNavigationCheck = true
    })
    const checkRoute = async (url) => {
      await p.waitForURL(url)
      assert(await p.evaluate(() => window.instrumentNavigationCheck), 'unexpected reload')
    }
    const menu = async () => {
      if (mobile) await p.locator('.fx-toggle').tap()
      const trigger = p.getByRole('button', { name: 'Markets', exact: true })
      if (mobile) await trigger.tap()
      else await trigger.press('Enter')
      return trigger
    }
    const market = await menu()
    assert.equal(await market.getAttribute('aria-current'), 'location')
    assert.equal(await p.locator('.fx-options a[aria-current="page"]').textContent(), navigationName)
    const switchMarket = p.getByRole('link', { name: alternate.name, exact: true })
    if (mobile) await switchMarket.tap()
    else await switchMarket.press('Enter')
    await checkRoute(home + 'markets/' + alternate.slug)
    assert.equal(await p.locator('dialog,.fx-options').count(), 0)
    assert.equal(await p.locator('figcaption strong').textContent(), alternate.symbol)
    await p.goBack()
    await checkRoute(instrument)
    await menu()
    await p.getByRole('link', { name: 'Markets overview', exact: true }).waitFor()
    await p.keyboard.press('Escape')
    if (mobile) await p.locator('dialog.drawer').getByRole('button', { name: 'Close' }).click()
    await checkRoute(instrument)
    const platformLink = p.locator('footer nav[aria-label="Platforms"]').getByRole('link', { name: 'MetaTrader 5', exact: true })
    assert.equal(await platformLink.getAttribute('href'), '/platforms/metatrader-5')
    await platformLink.click()
    await checkRoute(home + 'platforms/metatrader-5')
    await p.goBack()
    await checkRoute(instrument)
    await p.locator('header .fx-logo').click()
    await checkRoute(home)
    if (!mobile) await p.locator('.fx-scene img').evaluate((image) => image.decode())
    assert.match(await p.title(), /^Foxnance /)
    await menu()
    const option = p.getByRole('link', { name: navigationName, exact: true })
    if (mobile) await option.tap()
    else await option.press('Enter')
    await checkRoute(instrument)
    assert.equal(await p.locator('dialog,.fx-options').count(), 0)
    assert.equal(await p.evaluate(() => window.scrollY), 0)
    await p.goBack()
    await checkRoute(home)
    await p.goForward()
    await checkRoute(instrument)
    await p.getByRole('link', { name: 'Explore accounts' }).click()
    await checkRoute(home + '#accounts')
    await p.waitForFunction(
      () => Math.abs(document.querySelector('#accounts').getBoundingClientRect().top) < 120,
    )
    await p.locator('header .fx-logo').click()
    await checkRoute(home)
    const card = p
      .locator('#markets article')
      .filter({ has: p.getByRole('heading', { name: navigationName, exact: true }) })
    if (mobile) await card.tap()
    else await card.click()
    await checkRoute(instrument)
    assert.equal(await p.evaluate(() => window.scrollY), 0)
    assert.equal(await p.locator('figure').innerHTML(), chart)
    await p.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link').click()
    await checkRoute(home + '#markets')
    await p.waitForFunction(
      () => Math.abs(document.querySelector('#markets').getBoundingClientRect().top) < 120,
    )
    await context.close()
    console.log('Navigation, metadata and chart passed', mobile ? 'mobile' : 'desktop')
  }

  const server = await preview({
    preview: { host: '127.0.0.1', port, strictPort: true, open: false },
  })
  let browser
  try {
    browser = await chromium.launch({ channel: 'chrome' })
    await verify(browser, false)
    await verify(browser, true)
    console.log('Console and axe issues', JSON.stringify(errors))
    assert.deepEqual(errors, [])
  } finally {
    await browser?.close()
    await server.close()
  }
}
