import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const server = await preview({ preview: { host: '127.0.0.1', port: 4198, strictPort: true } })
const base = 'http://127.0.0.1:4198'
const output = '.tools/qa/signup'
mkdirSync(output, { recursive: true })

try {
  for (const [engine, options] of [[chromium, { channel: 'chrome' }], [chromium, { channel: 'msedge' }], [firefox, {}], [webkit, {}]]) {
    const browser = await engine.launch(options)
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
      const page = await context.newPage()
      const errors = []
      const posts = []
      const signupChunks = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => { if (response.url().startsWith(base) && response.status() >= 400) errors.push(response.url()) })
      page.on('request', request => {
        if (request.method() === 'POST') posts.push(request.url())
        if (/SignupDialog-.*[.]js/.test(request.url())) signupChunks.push(request.url())
      })
      await page.goto(base + '/markets/forex')
      assert.equal(signupChunks.length, 0, 'Signup should load on demand')
      const trigger = page.getByRole('button', { name: 'Open Account', exact: true })
      await trigger.click()
      await page.getByRole('dialog', { name: 'Log in' }).getByRole('button', { name: 'Sign up' }).click()
      const dialog = page.getByRole('dialog', { name: 'Create your account' })
      await dialog.waitFor()
      assert.equal(signupChunks.length, 1, 'Signup should load one on-demand chunk')
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'dialog-heading')
      assert.deepEqual(await dialog.locator('legend').allTextContents(), ['Personal details', 'Contact details', 'Country details'])
      assert.equal(await dialog.locator('.signup-legend img').count(), 0)
      const violations = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(violations.violations.map(v => v.id), [], 'Signup accessibility')
      await dialog.getByRole('button', { name: 'Sign up with Google' }).click()
      assert.match(await dialog.getByRole('status').innerText(), /not connected/)
      await dialog.getByLabel('Full name').fill('Test User')
      await dialog.getByLabel('Date of birth').fill('1995-05-20')
      await dialog.getByLabel('Email address').fill('test@example.com')
      await dialog.getByLabel('Phone country code').selectOption('PK')
      await dialog.getByLabel('Phone number').fill('123')
      await dialog.getByLabel('Country of birth').selectOption('PK')
      await dialog.getByLabel('Country of residence').selectOption('PK')
      await dialog.getByRole('button', { name: 'Continue to email verification' }).click()
      assert.match(await dialog.getByRole('alert').innerText(), /valid phone number/)
      await dialog.getByLabel('Phone number').fill('03001234567')
      await dialog.getByRole('button', { name: 'Continue to email verification' }).click()
      assert.match(await dialog.getByRole('status').innerText(), /have not been sent/)
      assert.deepEqual(posts, [], 'Unconfigured signup must not send personal data')
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 })
        assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Dialog overflow at ' + width)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Page overflow at ' + width)
        if (options.channel === 'chrome' && [390, 768, 1440].includes(width)) {
          await dialog.getByRole('heading', { name: 'Create your account' }).scrollIntoViewIfNeeded()
          await page.screenshot({ path: output + '/signup-' + width + '.png' })
        }
      }
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'detached' })
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true, 'Focus should return to trigger')
      await page.goto(base)
      await page.getByRole('button', { name: 'Open Account', exact: true }).click()
      await page.getByRole('dialog', { name: 'Log in' }).getByRole('button', { name: 'Sign up' }).click()
      await page.getByRole('dialog', { name: 'Create your account' }).getByRole('button', { name: 'Close' }).click()
      assert.deepEqual(errors, [])
      await context.close()
      const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 })
      const mobile = await touch.newPage()
      await mobile.goto(base + '/company/about-us')
      await mobile.getByRole('button', { name: 'Open Account', exact: true }).tap()
      await mobile.getByRole('dialog', { name: 'Log in' }).getByRole('button', { name: 'Sign up' }).tap()
      await mobile.getByRole('dialog', { name: 'Create your account' }).getByLabel('Phone country code').selectOption('US')
      await mobile.getByRole('dialog', { name: 'Create your account' }).getByRole('button', { name: 'Close' }).tap()
      await touch.close()
      console.log(options.channel || engine.name(), 'signup checks passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await new Promise(resolve => server.httpServer.close(resolve))
}
