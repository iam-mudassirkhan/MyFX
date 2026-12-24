import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 4193, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome' })
const base = 'http://127.0.0.1:4193'

function widgetMock(route) {
  const tag = route.request().url().includes('tv-ticker-tape.js') ? 'tv-ticker-tape' : 'tv-tickers'
  return route.fulfill({
    contentType: 'application/javascript',
    headers: { 'access-control-allow-origin': '*' },
    body: `customElements.define('${tag}', class extends HTMLElement {
      connectedCallback() {
        const root = this.attachShadow({mode:'closed'});
        root.innerHTML = '<span>EURUSD 1.2345 +0.12%</span>';
        if ('${tag}' === 'tv-ticker-tape') {
          const ticker = document.createElement('tv-infinite-ticker');
          ticker.speed = 30;
          ticker.attachShadow({mode:'closed'});
          root.append(ticker);
          window.testInfiniteTicker = ticker;
        }
        window.failTicker = () => { root.textContent = 'Something went wrong'; };
      }
    });`,
  })
}

try {
  for (const width of [320, 390, 768, 1440, 2560]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    let requests = 0
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/w/en/tv-ticker*.js', (route) => { requests++; return widgetMock(route) })
    await page.goto(base + '/markets/forex')
    assert.equal(requests, 0, 'Instrument pages must not load the homepage widget')
    await page.goto(base)
    await page.locator('.fx-price-card[data-status="ready"]').waitFor()
    const ticker = page.frameLocator('.fx-ticker-frame').locator('tv-ticker-tape')
    await ticker.waitFor({ state: 'attached' })
    assert.equal(requests, 1)
    assert.equal(await ticker.getAttribute('item-size'), 'compact')
    assert.equal(await ticker.getAttribute('direction'), 'horizontal')
    assert.equal(await ticker.getAttribute('hide-chart'), '')
    const frame = page.frames().find((item) => item.url().includes('market-ticker-widget.html'))
    assert.equal(await frame.evaluate(() => window.testInfiniteTicker.speed), 39)
    assert.equal((await ticker.getAttribute('symbols')).split(',').length, 6)
    assert.equal(await page.locator('.fx-ticker-frame').evaluate((el) => el.clientHeight), 46)
    assert.equal(await page.locator('.fx-ticker-frame').evaluate((el) => getComputedStyle(el).pointerEvents), 'none')
    assert.equal(await frame.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'hidden')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.equal(await page.getByRole('button', { name: /auto-slide/ }).count(), 0)
    await page.frameLocator('.fx-ticker-frame').locator('body').evaluate(() => window.failTicker())
    await page.getByText('Unable to fetch price').waitFor()
    await page.getByRole('button', { name: 'Try again' }).click()
    await page.locator('.fx-price-card[data-status="ready"]').waitFor()
    assert.deepEqual(errors, [])
    await page.close()
  }

  const reduced = await browser.newPage({ reducedMotion: 'reduce' })
  await reduced.route('**/w/en/tv-ticker*.js', widgetMock)
  await reduced.goto(base)
  await reduced.locator('.fx-price-card[data-status="ready"]').waitFor()
  await reduced.frameLocator('.fx-ticker-frame').locator('tv-tickers').waitFor({ state: 'attached' })
  assert.equal(await reduced.frameLocator('.fx-ticker-frame').locator('tv-ticker-tape').count(), 0)
  await reduced.close()

  const failed = await browser.newPage()
  await failed.route('**/w/en/tv-ticker*.js', (route) => route.abort())
  await failed.goto(base)
  await failed.getByText('Unable to fetch price').waitFor()
  assert.equal(await failed.locator('.fx-ticker-frame').count(), 0)
  await failed.close()
  console.log('Compact ticker, responsive layout, reduced motion and failure fallback passed.')
} finally {
  await browser.close()
  await server.close()
}
