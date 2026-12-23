import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const routes = ['/tools', '/tools/economic-calendar', '/tools/market-news-and-analysis', '/tools/trading-calculators']
const headings = ['Make informed decisions.', 'Economic calendar Market insight.', 'Market news and analysis.', 'Trading calculators']
const server = await preview({ preview: { host: '127.0.0.1', port: 4196, strictPort: true } })
const base = 'http://127.0.0.1:4196'
const output = '.tools/qa/tools'
mkdirSync(output, { recursive: true })

try {
  for (const route of routes) assert(existsSync(`dist${route}/index.html`), `Missing static entry ${route}`)
  for (const [engine, options] of [[chromium, { channel: 'chrome' }], [chromium, { channel: 'msedge' }], [firefox, {}], [webkit, {}]]) {
    const browser = await engine.launch(options)
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      const page = await context.newPage()
      await context.route('**/external-embedding/embed-widget-*.js', route => route.fulfill({
        contentType: 'application/javascript',
        body: `(() => { const script = document.currentScript; const frame = document.createElement('iframe'); frame.title = 'TradingView test widget'; frame.srcdoc = '<!doctype html><html lang="en"><title>Test widget</title><body>TradingView test data</body></html>'; script.parentNode.append(frame); })()`,
      }))
      const errors = []
      const videos = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => { if (response.url().startsWith(base) && response.status() >= 400) errors.push(response.url()) })
      page.on('request', request => { if (request.url().endsWith('.mp4')) videos.push(request.url()) })
      for (const [index, route] of routes.entries()) {
        await page.goto(base + route)
        await page.reload()
        assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), headings[index])
        assert.equal(await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Tools', exact: true }).getAttribute('aria-current'), 'location')
        await page.locator('main img').last().scrollIntoViewIfNeeded()
        await page.waitForFunction(() => [...document.querySelectorAll('main img')].every(img => img.complete && img.naturalWidth > 0))
        for (const width of [320, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: 900 })
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow ${route} at ${width}`)
          if (options.channel === 'chrome' && [390, 768, 1440].includes(width)) {
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
            await page.screenshot({ path: `${output}/${route.split('/').filter(Boolean).pop()}-${width}.png`, fullPage: true })
          }
        }
        const violations = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        assert.deepEqual(violations.violations.map(v => v.id), [], `Accessibility ${route}`)
        if (index === 1 || index === 2) {
          const panels = page.locator('.glass-panel--static')
          assert.equal(await panels.count(), 2)
          await page.emulateMedia({ reducedMotion: 'no-preference' })
          for (const panel of await panels.all()) {
            await panel.scrollIntoViewIfNeeded()
            await page.mouse.move(0, 0)
            await page.waitForTimeout(350)
            const surface = () => panel.evaluate(el => {
              const style = getComputedStyle(el)
              return [style.transform, style.boxShadow, style.borderColor, getComputedStyle(el, '::before').opacity, getComputedStyle(el, '::after').opacity, el.style.getPropertyValue('--spot-x')]
            })
            const before = await surface()
            await panel.hover({ position: { x: 30, y: 10 } })
            await page.waitForTimeout(350)
            assert(await panel.evaluate(el => el.matches(':hover')), `Panel not hovered: ${route}`)
            assert.deepEqual(await surface(), before, `Panel changed on hover: ${route}`)
            assert.equal(await panel.locator(':scope > .fx-edge-trace').count(), 0, `Panel border animated: ${route}`)
          }
          await page.emulateMedia({ reducedMotion: 'reduce' })
        }
        if (index === 2) {
          await page.locator('.tv-tool-host iframe').waitFor()
          await page.getByRole('button', { name: 'Metals outlook' }).click()
          assert.equal(await page.getByRole('button', { name: 'Metals outlook' }).getAttribute('aria-pressed'), 'true')
          await page.locator('#insight-detail').getByRole('heading', { name: 'Metals outlook' }).waitFor()
          await page.getByRole('button', { name: 'Global indices' }).click()
          await page.locator('#insight-detail').getByRole('heading', { name: 'Global indices' }).waitFor()
        }
      }
      assert.deepEqual(videos, [], 'Instrument-independent tools pages should not load the home video')
      await page.goto(base + '/tools')
      const cards = page.locator('.tool-resource-card')
      await cards.first().waitFor()
      assert.equal(await cards.count(), 6)
      await cards.getByRole('link', { name: 'Profit & loss' }).click()
      await page.waitForURL(base + routes[3] + '#profit-loss')
      await page.getByRole('heading', { name: 'Profit & loss' }).waitFor()
      const profit = page.locator('#profit-loss')
      assert.match(await profit.locator('.calculator-result strong').innerText(), /50 USD/)
      await profit.getByLabel('Trade direction').selectOption('sell')
      assert.match(await profit.locator('.calculator-result strong').innerText(), /-50 USD/)
      await profit.getByRole('button', { name: 'Reset example' }).click()
      await page.goBack()
      await page.waitForURL(base + routes[0])
      await cards.getByRole('link', { name: 'Economic calendar' }).click()
      await page.waitForURL(base + routes[1])
      await page.locator('.tv-tool-host iframe').first().waitFor()
      await page.getByRole('link', { name: /Economic Calendar by TradingView/ }).waitFor()
      await page.getByRole('link', { name: /Top stories by TradingView/ }).waitFor()
      await page.goBack()
      await page.waitForURL(base + routes[0])
      await cards.getByRole('link', { name: 'Market news' }).click()
      await page.waitForURL(base + routes[2])
      if (options.channel === 'chrome') {
        const blocked = await context.newPage()
        let blockedRequests = 0
        await blocked.route('**/external-embedding/embed-widget-*.js', route => {
          blockedRequests++
          return blockedRequests === 1 ? route.abort() : route.fulfill({
            contentType: 'application/javascript',
            body: `(() => { const script = document.currentScript; const frame = document.createElement('iframe'); frame.title = 'TradingView test widget'; frame.srcdoc = '<html lang="en"><title>Test widget</title><body>Test data</body></html>'; script.parentNode.append(frame); })()`,
          })
        })
        await blocked.goto(base + routes[2])
        await blocked.getByRole('button', { name: 'Retry widget' }).click()
        await blocked.locator('.tv-tool-host iframe').waitFor()
        await blocked.getByText('Loading TradingView…').waitFor({ state: 'hidden' })
        assert.equal(blockedRequests, 2)
        await blocked.close()
      }
      await page.goBack()
      await page.goForward()
      await page.waitForURL(base + routes[2])
      await page.getByRole('link', { name: 'Explore tools' }).click()
      await page.waitForURL(url => url.pathname === '/tools' && url.hash === '#trading-resources')
      await page.goto(base)
      await page.getByRole('link', { name: 'Explore tools for Trading calculators' }).click()
      await page.waitForURL(base + routes[3])
      await page.getByRole('heading', { name: 'Position size', exact: true }).waitFor()
      await page.goBack()
      await page.waitForURL(base + '/')
      const nav = page.getByRole('navigation', { name: 'Main' })
      const toolsTrigger = nav.getByRole('button', { name: 'Tools', exact: true })
      await toolsTrigger.click()
      assert.equal(page.url(), base + '/')
      assert.equal(await toolsTrigger.getAttribute('aria-expanded'), 'true')
      const menu = nav.locator('[data-section="tools"] .fx-options')
      assert.deepEqual(await menu.getByRole('link').allTextContents(), ['Tools overview', 'Trading calculators', 'Economic calendar', 'Market insights'])
      await menu.getByRole('link', { name: 'Trading calculators' }).click()
      await page.waitForURL(base + routes[3])
      assert.equal(await toolsTrigger.getAttribute('aria-expanded'), 'false')
      await toolsTrigger.click()
      await menu.getByRole('link', { name: 'Tools overview' }).click()
      await page.waitForURL(base + '/#tools')
      await page.waitForFunction(() => {
        const bounds = document.getElementById('tools')?.getBoundingClientRect()
        return bounds && bounds.top < innerHeight && bounds.bottom > 0 && scrollY > 0
      })
      assert.equal(await toolsTrigger.getAttribute('aria-expanded'), 'false')
      await page.goBack()
      await page.waitForURL(base + routes[3])
      await page.goBack()
      await page.waitForURL(base + '/')
      await toolsTrigger.focus()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Escape')
      assert.equal(await toolsTrigger.getAttribute('aria-expanded'), 'false')
      await toolsTrigger.click()
      await menu.getByRole('link', { name: 'Tools overview' }).click()
      await page.waitForURL(base + '/#tools')
      await page.waitForFunction(() => {
        const bounds = document.getElementById('tools')?.getBoundingClientRect()
        return bounds && bounds.top < innerHeight && bounds.bottom > 0 && scrollY > 0
      })
      await page.getByRole('navigation', { name: 'Resources' }).getByRole('link', { name: 'Trading tools' }).click()
      await page.waitForURL(base + '/tools')
      await page.mouse.move(0, 0)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await cards.first().hover()
      await page.waitForFunction(() => !!document.querySelector('.tool-resource-card[data-tilting]'))
      await context.close()

      const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 })
      await touch.route('**/external-embedding/embed-widget-*.js', route => route.abort())
      const mobile = await touch.newPage()
      await mobile.goto(base)
      await mobile.getByRole('button', { name: 'Open menu' }).tap()
      await mobile.getByRole('dialog').getByRole('button', { name: 'Tools', exact: true }).tap()
      assert.equal(mobile.url(), base + '/')
      await mobile.getByRole('dialog').getByRole('link', { name: 'Economic calendar' }).tap()
      await mobile.waitForURL(base + routes[1])
      await mobile.getByRole('button', { name: 'Open menu' }).tap()
      await mobile.getByRole('dialog').getByRole('button', { name: 'Tools', exact: true }).tap()
      await mobile.getByRole('dialog').getByRole('link', { name: 'Tools overview' }).tap()
      await mobile.waitForURL(base + '/#tools')
      await mobile.waitForFunction(() => {
        const bounds = document.getElementById('tools')?.getBoundingClientRect()
        return bounds && bounds.top < innerHeight && bounds.bottom > 0 && scrollY > 0
      })
      assert.equal(await mobile.getByRole('dialog').count(), 0)
      await touch.close()
      assert.deepEqual(errors, [])
      console.log(options.channel || engine.name(), 'tools checks passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await new Promise(resolve => server.httpServer.close(resolve))
}
