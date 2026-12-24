import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const routes = ['/company/about-us', '/company/contact-us', '/company/help-center', '/company/legal-documents']
const labels = ['About us', 'Contact', 'Help center', 'Legal documents']
const headings = ['Beyond boundaries. Beyond expectations.', 'Let’s connect. We are here to help.', 'How can we help?', 'Transparency and legal information.']
const server = await preview({ preview: { host: '127.0.0.1', port: 4197, strictPort: true } })
const base = 'http://127.0.0.1:4197'
const output = '.tools/qa/company'
mkdirSync(output, { recursive: true })

try {
  for (const route of routes) assert(existsSync('dist' + route + '/index.html'), 'Missing static entry ' + route)
  for (const [engine, options] of [[chromium, { channel: 'chrome' }], [chromium, { channel: 'msedge' }], [firefox, {}], [webkit, {}]]) {
    const browser = await engine.launch(options)
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      const page = await context.newPage()
      const errors = []
      const videos = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => { if (response.url().startsWith(base) && response.status() >= 400) errors.push(response.url()) })
      page.on('request', request => { if (request.url().endsWith('.mp4')) videos.push(request.url()) })

      for (const [index, route] of routes.entries()) {
        await page.goto(base + route)
        await page.reload()
        assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), headings[index])
        assert.equal(await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Company', exact: true }).getAttribute('aria-current'), 'location')
        await page.locator('main img').evaluateAll(images => images.forEach(image => { image.loading = 'eager' }))
        await page.waitForFunction(() => [...document.querySelectorAll('main img')].every(image => image.complete && image.naturalWidth > 0))
        if (index === 0) {
          const globe = page.getByRole('img', { name: 'Rotating white dotted globe with a subtle red glow' })
          await globe.scrollIntoViewIfNeeded()
          await page.waitForFunction(() => document.querySelector('canvas.company-dotted-globe')?.width > 0)
          const snapshot = () => globe.evaluate(canvas => canvas.toDataURL())
          const still = await snapshot()
          await page.waitForTimeout(250)
          assert.equal(await snapshot(), still, 'Reduced-motion globe should remain static')
          await page.emulateMedia({ reducedMotion: 'no-preference' })
          await page.waitForTimeout(350)
          assert.notEqual(await snapshot(), still, 'Globe should rotate when motion is enabled')
          await page.emulateMedia({ reducedMotion: 'reduce' })
        }
        for (const width of [320, 390, 768, 1024, 1440, 1920]) {
          await page.setViewportSize({ width, height: 900 })
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow ' + route + ' at ' + width)
          if (options.channel === 'chrome' && [390, 768, 1440].includes(width)) {
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
            await page.screenshot({ path: output + '/' + route.split('/').pop() + '-' + width + '.png', fullPage: true })
          }
        }
        const violations = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        assert.deepEqual(violations.violations.map(v => v.id), [], 'Accessibility ' + route)
      }
      assert.deepEqual(videos, [], 'Company pages should not load the homepage video')

      await page.setViewportSize({ width: 1440, height: 900 })
      const nav = page.getByRole('navigation', { name: 'Main' })
      const company = nav.getByRole('button', { name: 'Company', exact: true })
      for (const [index, label] of labels.entries()) {
        await company.click()
        const menu = nav.locator('[data-section="about"] .fx-options')
        await menu.getByRole('link', { name: label, exact: true }).click()
        await page.waitForURL(base + routes[index])
        assert.equal(await company.getAttribute('aria-expanded'), 'false')
      }
      await page.goBack()
      await page.waitForURL(base + routes[2])
      await page.goForward()
      await page.waitForURL(base + routes[3])
      await company.click()
      await nav.getByRole('link', { name: 'Company overview' }).click()
      await page.waitForURL(base + '/#about')
      await page.getByRole('link', { name: 'About us', exact: true }).last().click()
      await page.waitForURL(base + routes[0])
      await page.getByRole('link', { name: 'Contact Foxnance' }).click()
      await page.waitForURL(base + routes[1])
      await page.getByRole('link', { name: 'Contact us', exact: true }).click()
      await page.waitForURL(base + routes[1] + '#contact-form')
      const form = page.locator('#contact-form')
      await form.getByRole('button', { name: 'Submit enquiry' }).click()
      assert.equal(await form.locator('input:invalid').count(), 2)
      await form.getByLabel('Full name').fill('Test User')
      await form.getByLabel('Email address').fill('test@example.com')
      await form.getByLabel('Message').fill('A test enquiry.')
      await form.getByRole('button', { name: 'Submit enquiry' }).click()
      assert.match(await form.getByRole('status').innerText(), /has not been sent/)

      await page.getByRole('navigation', { name: 'Company' }).getByRole('link', { name: 'Help center' }).click()
      await page.waitForURL(base + routes[2])
      const faq = page.locator('summary').first()
      await faq.focus()
      await page.keyboard.press('Enter')
      assert.equal(await page.locator('details[open]').count(), 1)
      await page.getByRole('link', { name: 'Contact us', exact: true }).click()
      await page.waitForURL(base + routes[1])

      await page.goto(base + routes[0])
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const card = page.locator('.company-card').first()
      await card.scrollIntoViewIfNeeded()
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const bounds = await card.boundingBox()
      assert(bounds)
      await page.mouse.move(bounds.x + bounds.width * 0.3, bounds.y + bounds.height * 0.4)
      await page.mouse.move(bounds.x + bounds.width * 0.6, bounds.y + bounds.height * 0.5)
      await page.waitForFunction(() => !!document.querySelector('.company-card[data-tilting]'))
      await context.close()

      const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 })
      const mobile = await touch.newPage()
      await mobile.goto(base)
      await mobile.getByRole('button', { name: 'Open menu' }).tap()
      const dialog = mobile.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Company', exact: true }).tap()
      await dialog.getByRole('link', { name: 'Legal documents' }).tap()
      await mobile.waitForURL(base + routes[3])
      assert.equal(await dialog.count(), 0)
      await touch.close()
      assert.deepEqual(errors, [])
      console.log(options.channel || engine.name(), 'company checks passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await new Promise(resolve => server.httpServer.close(resolve))
}
