import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const server = await preview({ preview: { host: '127.0.0.1', port: 4194, strictPort: true } })
const base = 'http://127.0.0.1:4194'
const route = '/ib-partnerships'
const output = '.tools/qa'
mkdirSync(output, { recursive: true })
const errors = []

try {
  assert(existsSync('dist/ib-partnerships/index.html'), 'Missing static route entry')
  const media = await fetch(base + '/foxnance/partnership-marketing.webp')
  assert.equal(media.status, 200)
  assert.match(media.headers.get('content-type') || '', /^image\/webp/)
  const rings = await fetch(base + '/foxnance/partnership-rings.webp')
  assert.equal(rings.status, 200)
  assert.match(rings.headers.get('content-type') || '', /^image\/webp/)

  for (const [engine, options] of [[chromium, { channel: 'chrome' }], [chromium, { channel: 'msedge' }], [firefox, {}], [webkit, {}]]) {
    const browser = await engine.launch(options)
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      const videoRequests = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
      })
      page.on('request', (request) => {
        if (request.url().endsWith('.mp4')) videoRequests.push(request.url())
      })

      assert.equal((await page.goto(base + route)).status(), 200)
      await page.reload()
      await page.waitForFunction(() => document.title.includes('IB & Partnerships'))
      assert.match(await page.title(), /IB & Partnerships/)
      assert.equal(await page.locator('h1').innerText(), 'Grow together.\nBeyond boundaries.')
      const nav = page.getByRole('navigation', { name: 'Main' })
      const current = nav.getByRole('link', { name: 'IB & Partnerships' })
      assert.equal(await current.getAttribute('aria-current'), 'page')
      await page.getByRole('heading', { name: 'Dedicated support' }).scrollIntoViewIfNeeded()
      await page.waitForFunction(() => [...document.querySelectorAll('.partnership-page img')].every((img) => img.complete && img.naturalWidth > 0))
      assert.deepEqual(videoRequests, [])
      assert.equal(await page.locator('.partnership-card').count(), 2)
      assert.equal(await page.locator('.partnership-card img[src="/foxnance/partnership-brokers.webp"]').count(), 1)
      assert.equal(await page.locator('.partnership-card img[src="/foxnance/partnership-affiliate.webp"]').count(), 1)
      assert.equal(await page.locator('.partnership-resource').count(), 3)
      assert.deepEqual(await page.locator('.partnership-resource-top img').evaluateAll((images) => images.map((image) => image.getAttribute('src'))), [
        '/foxnance/partnership-brokers.webp',
        '/foxnance/partnership-affiliate.webp',
        '/foxnance/partnership-support.webp',
      ])

      for (const name of ['Introducing Brokers', 'Affiliate Partners']) {
        const learn = page.getByRole('button', { name: 'Learn more about ' + name })
        await learn.focus()
        await page.keyboard.press('Enter')
        const dialog = page.getByRole('dialog')
        await dialog.getByRole('heading', { name }).waitFor()
        await page.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
        assert(await learn.evaluate((element) => element === document.activeElement))
      }
      await page.getByRole('link', { name: 'Become a partner' }).first().click()
      await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === route && url.hash === '#partnership-resources')
      await page.getByRole('link', { name: 'Become a partner' }).last().click()

      const card = page.locator('.partnership-card').first()
      await card.hover()
      const box = await card.boundingBox()
      assert(box)
      await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.4)
      await page.waitForFunction(() => document.querySelector('.partnership-card')?.hasAttribute('data-tilting'))
      assert(await card.evaluate((element) => element.style.getPropertyValue('--spot-x').length > 0))
      await page.mouse.move(0, 0)
      await page.waitForFunction(() => !document.querySelector('.partnership-card')?.hasAttribute('data-tilting'))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await card.hover()
      assert.equal(await card.getAttribute('data-tilting'), null)
      assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id), [])
      await page.emulateMedia({ reducedMotion: 'no-preference' })

      if (options.channel === 'chrome') {
        await page.goto(base + route)
        await page.locator('.partnership-resource').last().scrollIntoViewIfNeeded()
        await page.waitForFunction(() => [...document.querySelectorAll('.partnership-page img')].every((img) => img.complete && img.naturalWidth > 0))
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        for (const width of [390, 768, 1366, 1440, 2560]) {
          await page.setViewportSize({ width, height: 900 })
          await page.screenshot({ path: output + '/ib-partnerships-' + width + '.png', fullPage: true })
        }
        for (let index = 0; index < 244; index++) {
          const width = Math.round(320 + index * 2240 / 243)
          await page.setViewportSize({ width, height: 900 })
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width)
        }
      }

      for (const width of [320, 360, 375, 390, 412, 430, 540, 600, 768, 820, 1024, 1280, 1366, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: 900 })
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width)
      }
      await page.setViewportSize({ width: 320, height: 700 })
      await page.evaluate(() => {
        const elements = [...document.querySelectorAll('main h1, main h2, main h3, main p, main button, main a')]
        const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize))
        elements.forEach((element, index) => { element.style.fontSize = sizes[index] * 1.25 + 'px' })
      })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Enlarged text overflow')
      for (const zoom of [1.25, 1.5, 2]) {
        await page.setViewportSize({ width: Math.round(1440 / zoom), height: Math.round(900 / zoom) })
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Zoom-equivalent layout overflow')
      }

      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(base)
      await page.getByRole('link', { name: 'Explore IB & Partnerships' }).click()
      await page.waitForURL(base + route)
      await page.goBack()
      await page.waitForURL(base + '/')
      await page.goForward()
      await page.waitForURL(base + route)
      await page.getByRole('navigation', { name: 'Resources' }).getByRole('link', { name: 'IB & Partnerships' }).click()
      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole('button', { name: 'Open menu' }).click()
      await page.getByRole('dialog').getByRole('link', { name: 'IB & Partnerships' }).click()
      assert.equal(await page.getByRole('dialog').count(), 0)
      await context.close()

      const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 })
      const mobile = await touch.newPage()
      await mobile.goto(base + route)
      await mobile.getByRole('button', { name: 'Open menu' }).tap()
      await mobile.getByRole('dialog').getByRole('link', { name: 'IB & Partnerships' }).tap()
      await mobile.getByRole('button', { name: 'Learn more about Introducing Brokers' }).tap()
      await mobile.getByRole('dialog').waitFor()
      await mobile.getByRole('button', { name: 'Close' }).tap()
      assert.equal(await mobile.locator('[data-tilting]').count(), 0)
      await mobile.setViewportSize({ width: 844, height: 390 })
      assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await touch.close()
      console.log(options.channel || engine.name(), 'passed')
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve))
}
