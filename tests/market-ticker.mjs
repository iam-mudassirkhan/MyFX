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
    let requests = 0
    await page.route(script, (route) => {
      requests++
      return route.fulfill({
        contentType: 'application/javascript',
        headers: { 'access-control-allow-origin': '*' },
        body: `customElements.define('tv-tickers', class extends HTMLElement {
          connectedCallback() {
            const root = this.attachShadow({mode:'closed'});
            root.textContent = 'EURUSD 1.2345';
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
    await page.frameLocator('.fx-ticker-frame').locator('body').evaluate(() => window.failTicker())
    await page.getByText('Unable to fetch price').waitFor()
    assert.equal(await page.locator('.fx-ticker-frame').count(), 0)
    await page.getByRole('button', { name: 'Try again' }).click()
    await page.locator('.fx-price-card[data-status="ready"]').waitFor()
    await page.close()
  }

  const page = await browser.newPage()
  await page.route(script, (route) => route.abort())
  await page.goto(base)
  await page.getByRole('status').getByText('Unable to fetch price').waitFor()
  assert.equal(await page.locator('.fx-ticker-frame').count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Try again' }).count(), 1)
  await page.close()
  console.log('Market ticker configuration, responsive layout, route isolation and failure fallback passed.')
} finally {
  await browser.close()
  await server.close()
}
