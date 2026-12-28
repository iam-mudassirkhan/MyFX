import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 4197, strictPort: true } })
mkdirSync('.tools/qa/login-focus', { recursive: true })
try {
  for (const [engine, options, name] of [[chromium, { channel: 'chrome' }, 'chrome'], [chromium, { channel: 'msedge' }, 'edge'],
    [firefox, {}, 'firefox'], [webkit, {}, 'webkit']]) {
    const browser = await engine.launch(options)
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      await page.route('https://**/*', (route) => route.abort())
      await page.goto('http://127.0.0.1:4197/sign-in', { waitUntil: 'domcontentloaded' })
      const dialog = page.getByRole('dialog', { name: 'Log in' })
      const email = dialog.getByLabel('Email address')
      const password = dialog.getByLabel('Password', { exact: true })
      await dialog.waitFor()
      for (const width of name === 'chrome' ? [390, 1440] : [1440]) {
        await page.setViewportSize({ width, height: 850 })
        for (const input of [email, password]) {
          await input.blur()
          const before = await input.evaluate((el) => getComputedStyle(el.parentElement).borderTopColor)
          await input.click()
          const focused = await input.evaluate((el) => ({
            outline: getComputedStyle(el).outlineStyle,
            border: getComputedStyle(el).borderTopStyle,
            outer: getComputedStyle(el.parentElement).borderTopColor,
            shadow: getComputedStyle(el.parentElement).boxShadow,
          }))
          assert.equal(focused.outline, 'none')
          assert.equal(focused.border, 'none')
          assert.notEqual(focused.outer, before)
          assert.notEqual(focused.shadow, 'none')
        }
        await page.keyboard.press('Tab')
        const reveal = dialog.getByRole('button', { name: 'Show password' })
        await reveal.focus()
        assert.notEqual(await reveal.evaluate((el) => getComputedStyle(el).outlineStyle), 'none')
        await page.keyboard.press('Shift+Tab')
        assert.equal(await password.evaluate((el) => getComputedStyle(el).outlineStyle), 'none')
        if (name === 'chrome') await dialog.screenshot({ path: '.tools/qa/login-focus/password-' + width + '.png' })
      }
      console.log(name, 'single login field focus and keyboard navigation passed')
    } finally { await browser.close() }
  }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
