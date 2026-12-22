import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 4218, strictPort: true } })
const routes = [
  '/', '/markets/forex', '/markets/precious-metals', '/markets/indices',
  '/markets/commodities', '/markets/shares-cfds', '/markets/crypto-cfds',
  '/accounts/compare', '/accounts/trading-conditions', '/platforms/metatrader-5',
  '/platforms/webtrader', '/ib-partnerships', '/academy',
]
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  for (const route of routes) {
    await page.goto('http://127.0.0.1:4218' + route)
    await page.locator('.fx h1').waitFor()
    for (const overrides of [false, true]) {
      const colors = await page.evaluate(({ route, overrides }) => {
        const root = document.documentElement
        if (overrides) {
          root.style.setProperty('--brand-black', '#080808')
          root.style.setProperty('--brand-white', '#f0f0f0')
          root.style.setProperty('--brand-red', '#bb2233')
        }
        const probe = document.createElement('span')
        document.body.append(probe)
        const resolve = (token) => {
          probe.style.color = 'var(' + token + ')'
          return getComputedStyle(probe).color
        }
        const accent = document.querySelector(
          route === '/' ? '.fx-headline-accent' : '.fx h1 span',
        )
        const logo = document.querySelector('.fx-header .fx-logo')
        const result = {
          black: resolve('--brand-black'),
          white: resolve('--brand-white'),
          red: resolve('--brand-red'),
          canvas: getComputedStyle(document.querySelector('.fx')).backgroundColor,
          header: getComputedStyle(document.querySelector('.fx-header')).backgroundColor,
          footer: getComputedStyle(document.querySelector('.fx-footer')).backgroundColor,
          heading: getComputedStyle(document.querySelector('.fx h1')).color,
          accent: accent && getComputedStyle(accent).color,
          logoWhite: getComputedStyle(logo, '::before').backgroundColor,
          logoRed: getComputedStyle(logo, '::after').backgroundColor,
        }
        probe.remove()
        return result
      }, { route, overrides })
      for (const surface of ['canvas', 'header', 'footer'])
        assert.equal(colors[surface], colors.black, route + ' ' + surface)
      assert.equal(colors.heading, colors.white, route + ' heading')
      assert.equal(colors.accent, colors.red, route + ' accent')
      assert.equal(colors.logoWhite, colors.white, route + ' logo white')
      assert.equal(colors.logoRed, colors.red, route + ' logo red')
    }
  }
  console.log('Brand palette and runtime overrides verified on', routes.length, 'routes')
} finally {
  await browser?.close()
  await server.close()
}
