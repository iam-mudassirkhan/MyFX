import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const server = await preview({ preview: { host: '127.0.0.1', port: 4195, strictPort: true } })
const base = 'http://127.0.0.1:4195'
const route = '/academy'
const output = '.tools/qa'
mkdirSync(output, { recursive: true })
const titles = ['Trading basics', 'Technical analysis', 'Risk management', 'Market terminology', 'Fundamental analysis', 'Market psychology']
const errors = []

try {
  assert(existsSync('dist/academy/index.html'), 'Missing static Academy entry')
  for (const asset of [
    'home-v2/academy.webp', 'home-v2/academy-640.webp', 'academy-books.webp',
    'partnership-marketing.webp', 'academy-risk.webp', 'academy-globe.webp', 'academy-psychology.webp',
    'academy-icon-basics.webp', 'academy-icon-risk.webp', 'academy-icon-terminology.webp',
    'academy-icon-psychology.webp', 'tool-art/chart-320.webp', 'tool-art/globe-320.webp',
  ]) {
    const response = await fetch(base + '/foxnance/' + asset)
    assert.equal(response.status, 200, asset)
    assert.match(response.headers.get('content-type') || '', /^image\/webp/, asset)
  }
  for (const [engine, options] of [[chromium, { channel: 'chrome' }], [chromium, { channel: 'msedge' }], [firefox, {}], [webkit, {}]]) {
    const browser = await engine.launch(options)
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      const videoRequests = []
      let checkingArtwork = false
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
      page.on('requestfailed', (request) => {
        if (checkingArtwork && request.url().endsWith('.webp')) {
          errors.push('Failed artwork: ' + request.url())
        }
      })
      assert.equal((await page.goto(base + route)).status(), 200)
      await page.reload()
      checkingArtwork = true
      await page.waitForFunction(() => document.title.includes('Foxnance Academy'))
      assert.equal(await page.locator('h1').innerText(), 'Learn. Trade.\nGrow.')
      const nav = page.getByRole('navigation', { name: 'Main' })
      assert.equal(await nav.getByRole('link', { name: 'Academy' }).getAttribute('aria-current'), 'page')
      const cards = page.locator('.academy-resource')
      assert.equal(await cards.count(), 6)
      assert.equal(await cards.locator('img').count(), 6)
      assert.equal(await page.locator('.academy-journey img').count(), 1)
      assert.deepEqual((await cards.locator('h3').allTextContents()).map((title) => title.trim()), titles)
      assert.equal(await cards.locator('.metallic-badge').count(), 6)
      assert.deepEqual(await cards.locator('.metallic-badge').allTextContents(), ['FX', 'CH', 'R', 'M', 'A', 'P'])
      assert.equal(await cards.locator('a, button, [tabindex]').count(), 6)
      assert.equal(await cards.first().getByRole('link', { name: 'Trading basics' }).getAttribute('href'), '/academy/trading-basics')
      await cards.last().scrollIntoViewIfNeeded()
      await page.waitForFunction(() => [...document.querySelectorAll('.academy-page img')].every((img) => img.complete && img.naturalWidth > 0))
      await page.locator('.academy-page').evaluate(async (element) => {
        await Promise.all([...element.querySelectorAll('img')].map((image) => image.decode()))
      })
      checkingArtwork = false
      assert.deepEqual(videoRequests, [], 'Homepage video loaded on Academy')
      await cards.first().getByRole('link', { name: 'Trading basics' }).click()
      await page.waitForURL('**/academy/trading-basics')
      await page.getByRole('navigation', { name: 'Trading basics topics' }).waitFor()
      assert.equal(await page.locator('.basics-topics section').count(), 8)
      assert.equal(await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Academy' }).getAttribute('aria-current'), 'location')
      await page.goBack()
      await page.waitForURL('**/academy')
      await page.goForward()
      await page.waitForURL('**/academy/trading-basics')
      await page.getByRole('navigation', { name: 'Trading basics topics' }).getByRole('link', { name: /Bid, ask and spread/ }).click()
      await page.waitForURL('**/academy/trading-basics#spread')
      await page.reload()
      await page.getByRole('heading', { name: 'Bid, ask and spread' }).waitFor()
      assert.equal(await page.getByRole('heading', { name: 'Bid, ask and spread' }).count(), 1)
      assert.match(await page.locator('.trading-basics-page .instrument-hero img').getAttribute('src'), /academy-icon-basics\.webp$/)
      if (options.channel === 'chrome') {
        for (const id of ['orders', 'positions']) {
          await page.locator('#' + id).evaluate((element) => element.scrollIntoView({ behavior: 'instant', block: 'start' }))
          await page.waitForFunction((topic) => document.querySelector('.basics-index a[aria-current="location"]')?.getAttribute('href') === '#' + topic, id)
        }
        await page.setViewportSize({ width: 390, height: 900 })
        const toggle = page.getByRole('button', { name: /Topic guide/ })
        await toggle.click()
        await page.getByRole('navigation', { name: 'Trading basics topics' }).getByRole('link', { name: /Leverage and margin/ }).click()
        await page.waitForFunction(() => document.querySelector('.basics-index a[aria-current="location"]')?.getAttribute('href') === '#leverage')
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
        assert.match(await toggle.innerText(), /Leverage and margin/)
      }
      if (options.channel === 'chrome') {
        for (const width of [320, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: 900 })
          await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Trading basics overflow at ${width}px`)
          if (width === 390 || width === 1440) await page.screenshot({ path: output + '/trading-basics-' + width + '.png' })
        }
        assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations.map((violation) => violation.id), [])
        await page.setViewportSize({ width: 1440, height: 900 })
      }
      await page.goto(base + route)
      await page.getByRole('link', { name: 'Explore learning' }).focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => location.hash === '#learning-resources')
      await page.getByRole('link', { name: 'Start learning' }).click()
      await page.waitForFunction(() => location.hash === '#learning-resources')

      const card = cards.first()
      // Finish anchor scrolling before checking pointer state. Scroll resets tilt.
      await card.evaluate((element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }))
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await card.hover()
      const box = await card.boundingBox()
      assert(box)
      await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.4)
      await page.waitForFunction(() => document.querySelector('.academy-resource')?.hasAttribute('data-tilting'))
      await page.waitForFunction(() => !!document.querySelector('.academy-resource')?.style.getPropertyValue('--spot-x'))
      await page.waitForTimeout(150)
      assert.notEqual(await card.evaluate((element) => getComputedStyle(element).transform), 'none')
      if (options.channel === 'chrome') {
        await card.screenshot({ path: output + '/academy-card-tilt.png' })
      }
      await page.mouse.move(0, 0)
      await page.waitForFunction(() => !document.querySelector('.academy-resource')?.hasAttribute('data-tilting'))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await card.hover()
      assert.equal(await card.getAttribute('data-tilting'), null)
      assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations.map((violation) => violation.id), [])
      await page.emulateMedia({ reducedMotion: 'no-preference' })

      if (options.channel === 'chrome') {
        await page.goto(base + route)
        await cards.last().scrollIntoViewIfNeeded()
        await page.waitForFunction(() => [...document.querySelectorAll('.academy-page img')].every((img) => img.complete && img.naturalWidth > 0))
        for (const width of [390, 768, 1366, 1440, 2560]) {
          await page.setViewportSize({ width, height: 900 })
          await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
          await page.screenshot({ path: output + '/academy-' + width + '.png', fullPage: true })
        }
        for (const [selector, name] of [['.instrument-hero', 'hero'], ['#learning-resources', 'resources'], ['.academy-journey', 'journey']]) {
          await page.locator(selector).screenshot({ path: output + '/academy-' + name + '.png' })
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
        const columns = await page.locator('#learning-resources .fx-grid').evaluate((element) =>
          getComputedStyle(element).gridTemplateColumns.split(' ').length)
        assert.equal(columns, width <= 700 ? 1 : width <= 1000 ? 2 : 3, 'Grid columns at ' + width)
      }
      await page.setViewportSize({ width: 320, height: 700 })
      await page.evaluate(() => {
        const elements = [...document.querySelectorAll('main h1, main h2, main h3, main p, main a')]
        const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize))
        elements.forEach((element, index) => { element.style.fontSize = sizes[index] * 1.25 + 'px' })
      })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Enlarged text overflow')
      for (const zoom of [1.25, 1.5, 2]) {
        await page.setViewportSize({ width: Math.round(1440 / zoom), height: Math.round(900 / zoom) })
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Zoom-equivalent overflow')
      }

      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(base)
      await page.getByRole('link', { name: 'Explore Academy' }).click()
      await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === route)
      await page.goBack()
      await page.waitForURL(base + '/')
      await page.goForward()
      await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === route)
      await page.getByRole('navigation', { name: 'Resources' }).getByRole('link', { name: 'Academy' }).click()
      await page.goto(base)
      await nav.getByRole('link', { name: 'Academy' }).click()
      await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === route)
      await context.close()

      const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 })
      const mobile = await touch.newPage()
      await mobile.goto(base)
      await mobile.getByRole('button', { name: 'Open menu' }).tap()
      await mobile.getByRole('dialog').getByRole('link', { name: 'Academy' }).tap()
      await mobile.getByRole('heading', { name: 'Learn. Trade. Grow.' }).waitFor()
      assert.equal(await mobile.getByRole('dialog').count(), 0)
      await mobile.locator('.academy-resource').first().tap()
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
