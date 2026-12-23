import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 4193, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome' })
const base = 'http://127.0.0.1:4193'
const script = '**/w/en/tv-tickers.js'

try {
  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    let requests = 0
    await page.route(script, (route) => {
      requests++
      return route.fulfill({
        contentType: 'application/javascript',
        headers: { 'access-control-allow-origin': '*' },
        body: `customElements.define('tv-ticker-chart-item', class extends HTMLElement {
          connectedCallback() { this.attachShadow({mode:'closed'}).textContent = 'EURUSD 1.2345'; }
        });
        customElements.define('tv-horizontal-scroller', class extends HTMLElement {
          connectedCallback() {
            const root = this.attachShadow({mode:'closed'});
            const style = document.createElement('style');
            style.textContent = ':host{display:block;width:100%}.scroller{display:flex;gap:16px;overflow:auto;padding:0 8px}tv-ticker-chart-item{display:block;flex:0 0 280px;height:60px}@media(max-width:700px){tv-ticker-chart-item{flex-basis:100%}}';
            const scroller = document.createElement('div'); scroller.className = 'scroller';
            for (let i = 0; i < 6; i++) scroller.append(document.createElement('tv-ticker-chart-item'));
            root.append(style, scroller); window.testScroller = scroller;
          }
        });
        customElements.define('tv-tickers', class extends HTMLElement {
          connectedCallback() {
            const root = this.attachShadow({mode:'closed'});
            root.append(document.createElement('tv-horizontal-scroller'));
            window.failTicker = () => { root.textContent = 'Something went wrong'; };
          }
        });`,
      })
    })
    await page.goto(base + '/markets/forex')
    assert.equal(requests, 0, 'Instrument pages must not load the homepage widget')
    await page.goto(base)
    await page.locator('.fx-price-card[data-status="ready"]').waitFor()
    const ticker = page.frameLocator('.fx-ticker-frame').locator('tv-tickers')
    await ticker.waitFor({ state: 'attached' })
    assert.equal(requests, 1, 'The widget script should load once')
    assert.equal(await ticker.getAttribute('theme'), 'dark')
    assert.equal(await ticker.getAttribute('item-size'), 'normal')
    assert.equal((await ticker.getAttribute('symbols')).split(',').length, 6)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.equal(await page.getByRole('button', { name: /auto-slide/ }).count(), 0)
    if (width === 390) {
      await page.locator('.fx-ticker-frame').scrollIntoViewIfNeeded()
      const frame = page.frames().find((item) => item.url().includes('market-ticker-widget.html'))
      await frame.waitForFunction(() => window.testScroller?.scrollLeft > 30, null, { timeout: 12000 })
      await page.waitForTimeout(800)
      const centerError = await frame.evaluate(() => {
        const scroller = window.testScroller
        const rect = scroller.getBoundingClientRect()
        return Math.min(...[...scroller.children].map((item) => {
          const box = item.getBoundingClientRect()
          return Math.abs(box.left + box.width / 2 - rect.left - rect.width / 2)
        }))
      })
      assert(centerError < 3, `Mobile quote should be centered: ${centerError}`)
      await frame.evaluate(() => {
        window.testScroller.scrollTo({ left: window.testScroller.scrollWidth, behavior: 'instant' })
        slideQuotes()
      })
      await frame.waitForFunction(() => !wrapping && window.testScroller.scrollLeft < 3)
      await frame.evaluate(() => slideQuotes())
      await frame.waitForFunction(() => window.testScroller.scrollLeft > 30)
    }
    if (width === 1440) {
      await page.locator('.fx-ticker-frame').scrollIntoViewIfNeeded()
      const frame = page.frames().find((item) => item.url().includes('market-ticker-widget.html'))
      await frame.waitForFunction(() => window.testScroller?.scrollLeft > 30, null, { timeout: 12000 })
    }
    await page.frameLocator('.fx-ticker-frame').locator('body').evaluate(() => window.failTicker())
    await page.getByText('Unable to fetch price').waitFor()
    assert.equal(await page.locator('.fx-ticker-frame').count(), 0)
    await page.getByRole('button', { name: 'Try again' }).click()
    await page.locator('.fx-price-card[data-status="ready"]').waitFor()
    assert.deepEqual(errors, [])
    await page.close()
  }

  const page = await browser.newPage()
  await page.route(script, (route) => route.abort())
  await page.goto(base)
  await page.getByRole('status').getByText('Unable to fetch price').waitFor()
  assert.equal(await page.locator('.fx-ticker-frame').count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Try again' }).count(), 1)
  await page.close()
  const reduced = await browser.newPage({ reducedMotion: 'reduce' })
  await reduced.route(script, (route) => route.fulfill({ contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' },
    body: `customElements.define('tv-tickers', class extends HTMLElement { connectedCallback() { this.attachShadow({mode:'closed'}).textContent = 'EURUSD 1.2345'; } });` }))
  await reduced.goto(base)
  await reduced.locator('.fx-price-card[data-status="ready"]').waitFor()
  assert.equal(await reduced.getByRole('button', { name: /auto-slide/ }).count(), 0)
  const reducedFrame = reduced.frames().find((item) => item.url().includes('market-ticker-widget.html'))
  assert.equal(await reducedFrame.evaluate(() => sliding), false)
  await reduced.close()
  console.log('Market ticker configuration, responsive layout, route isolation and failure fallback passed.')
} finally {
  await browser.close()
  await server.close()
}
