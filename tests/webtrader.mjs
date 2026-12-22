import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const server = await preview({ preview: { host: '127.0.0.1', port: 4192, strictPort: true } })
const base = 'http://127.0.0.1:4192'
const route = '/platforms/webtrader'
const output = '.tools/qa'
mkdirSync(output, { recursive: true })
const errors = []
try {
  const artwork = await fetch(base + '/foxnance/home-icons/webtrader-devices.webp')
  assert.equal(artwork.status, 200)
  assert.match(artwork.headers.get('content-type') || '', /^image\/webp/)
  const staticEntry = await fetch(base + '/platforms/webtrader/')
  assert.equal(staticEntry.status, 200)
  assert.match(await staticEntry.text(), /\/assets\//)
  for (const [engine, options] of [[chromium, { channel: 'chrome' }], [chromium, { channel: 'msedge' }], [firefox, {}], [webkit, {}]]) {
    const browser = await engine.launch(options)
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
      })
      const response = await page.goto(base + route)
      assert.equal(response.status(), 200)
      assert.equal(await page.locator('h1').innerText(), 'Foxnance WebTrader\nTrade your way.')
      await page.reload()
      await page.locator('.webtrader-panel img').scrollIntoViewIfNeeded()
      await page.waitForFunction(() => [...document.querySelectorAll('.webtrader-page img')].every((img) => img.complete && img.naturalWidth === 600 && img.naturalHeight === 420))
      for (const img of await page.locator('.webtrader-page img').all()) {
        assert.match(await img.getAttribute('src'), /\/home-icons\/webtrader-devices\.webp$/)
      }
      assert.equal(await page.locator('video').count(), 0)
      const nav = page.getByRole('navigation', { name: 'Main' })
      const platforms = nav.getByRole('button', { name: 'Platforms' })
      assert.equal(await platforms.getAttribute('aria-current'), 'location')
      await platforms.focus()
      await page.keyboard.press('ArrowDown')
      await nav.getByRole('link', { name: 'Foxnance WebTrader' }).waitFor()
      await page.keyboard.press('Escape')
      assert.equal(await platforms.getAttribute('aria-expanded'), 'false')
      const panel = page.locator('.webtrader-panel')
      await panel.hover()
      await page.waitForTimeout(150)
      const bounds = await panel.boundingBox()
      assert(bounds)
      await page.mouse.move(bounds.x + bounds.width * 0.4, bounds.y + bounds.height * 0.4)
      await page.waitForFunction(() => document.querySelector('.webtrader-panel').hasAttribute('data-tilting'))
      assert(await panel.evaluate((el) => el.style.getPropertyValue('--spot-x').length > 0))
      await page.mouse.move(0, 0)
      await page.waitForFunction(() => !document.querySelector('.webtrader-panel').hasAttribute('data-tilting'))
      if (engine === chromium && options.channel === 'chrome') {
        await page.screenshot({ path: output + '/webtrader-hover.png' })
        for (const [side, position] of [['left', 0.15], ['right', 0.85]]) {
          await page.mouse.move(bounds.x + bounds.width * position, bounds.y + bounds.height * 0.5)
          await page.waitForTimeout(350)
          await page.screenshot({ path: output + '/webtrader-tilt-' + side + '.png' })
        }
        await page.mouse.move(0, 0)
        await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0) })
        await platforms.click()
        await page.waitForTimeout(250)
        await page.screenshot({ path: output + '/webtrader-dropdown.png' })
        await page.keyboard.press('Escape')
        await page.evaluate(() => document.activeElement?.blur())
        await page.waitForTimeout(350)
        for (const width of [390, 768, 1366, 1440, 2560]) {
          await page.setViewportSize({ width, height: 900 })
          await page.screenshot({ path: output + '/webtrader-' + width + '.png', fullPage: true })
        }
        for (let index = 0; index < 244; index++) {
          await page.setViewportSize({ width: Math.round(320 + index * 2240 / 243), height: 900 })
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow')
        }
      }
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await panel.hover()
      assert.equal(await panel.getAttribute('data-tilting'), null)
      const accessibility = await new AxeBuilder({ page }).analyze()
      assert.deepEqual(accessibility.violations.map((item) => item.id), [])
      await page.getByRole('link', { name: 'Platform information' }).click()
      await page.waitForURL(base + route + '#platform-access')
      await page.getByRole('link', { name: 'Compare accounts' }).click()
      await page.waitForURL(base + '/accounts/compare')
      await page.goBack()
      await page.waitForURL(base + route + '#platform-access')
      await page.goto(base)
      await page.getByRole('link', { name: 'Explore WebTrader' }).click()
      await page.waitForURL(base + route)
      await page.goto(base)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole('button', { name: 'Open menu' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Platforms' }).click()
      await page.getByRole('dialog').getByRole('link', { name: 'Foxnance WebTrader' }).click()
      await page.waitForURL(base + route)
      await context.close()
      if (options.channel === 'chrome') {
        for (const deviceScaleFactor of [2, 3]) {
          const touch = await browser.newContext({
            viewport: { width: 390, height: 844 },
            deviceScaleFactor,
            hasTouch: true,
            isMobile: true,
          })
          const mobile = await touch.newPage()
          await mobile.goto(base + route)
          await mobile.getByRole('button', { name: 'Open menu' }).tap()
          await mobile.getByRole('dialog').getByRole('button', { name: 'Platforms' }).tap()
          await mobile.getByRole('dialog').getByRole('link', { name: 'Foxnance WebTrader' }).tap()
          await mobile.getByRole('link', { name: 'Platform information' }).tap()
          assert.equal(await mobile.locator('.webtrader-panel').getAttribute('data-tilting'), null)
          await mobile.setViewportSize({ width: 844, height: 390 })
          assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
          await touch.close()
        }
      }
      console.log(options.channel || engine.name(), 'passed')
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve))
}
