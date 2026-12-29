import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const chapters = ['trading-basics', 'technical-analysis', 'risk-management', 'market-terminology', 'fundamental-analysis', 'market-psychology']
const lessons = chapters.flatMap((chapter) => [1, 2].map((page) => `${chapter}/${page}`))
const server = await preview({ preview: { host: '127.0.0.1', port: 4196, strictPort: true } })
const base = 'http://127.0.0.1:4196'
mkdirSync('.tools/qa', { recursive: true })

try {
  for (const lesson of lessons) assert(existsSync(`dist/academy/${lesson}/index.html`))
  assert(existsSync('dist/academy/quiz/index.html'))
  const browsers = [[chromium, { channel: 'chrome' }], [chromium, { channel: 'msedge' }], [firefox, {}], [webkit, {}]]
  for (const [engine, options] of browsers.filter(([engine, options]) => !process.env.ACADEMY_BROWSER || (options.channel || engine.name()) === process.env.ACADEMY_BROWSER)) {
    const browser = await engine.launch(options)
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`) })
      assert.equal((await page.goto(base + '/academy/quiz')).status(), 200)
      await page.getByRole('heading', { name: 'Complete the course to unlock the quiz' }).waitFor()
      assert.equal(await page.getByRole('button', { name: 'Start demo quiz' }).count(), 0)
      await page.goto(base + '/academy')
      await page.locator('.academy-resource').first().waitFor()
      assert.equal(await page.locator('.academy-resource a').count(), 6)
      await page.getByRole('button', { name: 'Sign up' }).click()
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('#academy-account').getByRole('button', { name: 'Login' }).click()
      await page.getByRole('dialog').getByRole('heading', { name: 'Log in', exact: true }).waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('link', { name: 'Continue learning' }).click()
      for (const [index, lesson] of lessons.entries()) {
        await page.waitForURL(base + '/academy/' + lesson)
        assert.equal(await page.locator('.course-lesson-content h2').count(), 1)
        if (index === 0) {
          await page.reload()
          await page.locator('.course-lesson-content').waitFor()
          for (const width of [320, 390, 768, 1024, 1440]) {
            await page.setViewportSize({ width, height: 900 })
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}`)
          }
          await page.setViewportSize({ width: 390, height: 844 })
          await page.waitForFunction(() => {
            const toggle = document.querySelector('.course-index-toggle')
            return toggle && getComputedStyle(toggle).display !== 'none'
          })
          const guide = page.getByRole('button', { name: /Course guide/ })
          await guide.click()
          assert.equal(await guide.getAttribute('aria-expanded'), 'true')
          await guide.click()
          if (options.channel === 'chrome') await page.screenshot({ path: '.tools/qa/academy-lesson-390.png', fullPage: true })
          await page.setViewportSize({ width: 1440, height: 900 })
          if (options.channel === 'chrome') {
            assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations.map((item) => item.id), [])
            await page.screenshot({ path: '.tools/qa/academy-lesson-1440.png', fullPage: true })
          }
        }
        await page.getByRole('link', { name: /Complete &/ }).click()
      }
      await page.waitForURL(base + '/academy/quiz')
      await page.getByRole('heading', { name: 'Ready for the demo quiz?' }).waitFor()
      await page.reload()
      await page.getByRole('button', { name: 'Start demo quiz' }).click()
      const fieldsets = page.locator('.course-quiz-form fieldset')
      assert.equal(await fieldsets.count(), 6)
      for (const field of await fieldsets.all()) await field.getByRole('radio').nth(0).check()
      await page.getByRole('button', { name: 'Submit demo quiz' }).click()
      await page.getByRole('heading', { name: 'Keep practising' }).waitFor()
      assert.match(await page.locator('.course-score').innerText(), /2 \/ 6 marks/)
      await page.getByRole('button', { name: 'Retry demo quiz' }).click()
      for (const [index, answer] of [0, 1, 2, 0, 1, 2].entries()) await fieldsets.nth(index).getByRole('radio').nth(answer).check()
      await page.getByRole('button', { name: 'Submit demo quiz' }).click()
      await page.getByRole('heading', { name: 'Quiz passed' }).waitFor()
      assert.match(await page.locator('.course-score').innerText(), /6 \/ 6 marks/)
      assert.match(await page.locator('.course-quiz-panel').innerText(), /100 credits/)
      await page.reload()
      await page.getByRole('heading', { name: 'Quiz passed' }).waitFor()
      await page.getByRole('link', { name: 'Back to Academy' }).click()
      assert.match(await page.locator('.academy-course-status').innerText(), /12 of 12 lessons/)
      assert.match(await page.locator('.academy-course-status').innerText(), /100 credits/)
      if (options.channel === 'chrome') assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations.map((item) => item.id), [])
      assert.deepEqual(errors, [])
      await context.close()
      console.log(options.channel || engine.name(), 'academy course passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve))
}
