import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'

// Keep the browser tooling separate from the shipping website.
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const url = 'http://127.0.0.1:4183/'
const errors = []
const violations = []
const out = '.tools/qa'
mkdirSync(out, { recursive: true })

function observeVitals() {
  const metrics = (window.metrics = { lcp: 0, cls: 0, maxEventMs: 0 })
  for (const type of ['largest-contentful-paint', 'layout-shift', 'event']) {
    new PerformanceObserver((list) => {
      for (const item of list.getEntries()) {
        if (type === 'largest-contentful-paint') {
          metrics.lcp = item.startTime
          metrics.element = item.element?.currentSrc?.split('/').pop() || item.element?.tagName
        }
        if (type === 'layout-shift' && !item.hadRecentInput) metrics.cls += item.value
        if (type === 'event' && item.interactionId && item.duration > metrics.maxEventMs) {
          metrics.maxEventMs = item.duration
          metrics.slowest =
            item.name +
            ' ' +
            (item.target?.getAttribute('aria-label') || item.target?.textContent?.slice(0, 20))
        }
      }
    }).observe({ type, buffered: true, ...(type === 'event' ? { durationThreshold: 16 } : {}) })
  }
}

async function load(browser, options, fail = false) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  const videoRequests = []
  page.on('request', (request) => {
    if (/\.mp4(?:\?|$)/i.test(request.url())) videoRequests.push(request.url())
  })
  await page.addInitScript(observeVitals)
  page.setDefaultTimeout(10000)
  if (fail) await page.route('**/home-v3/home-hero-v3.jpg', (route) => route.abort())
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !(fail && msg.location().url.endsWith('/home-hero-v3.jpg')))
      errors.push([msg.text(), msg.location().url])
  })
  await page.goto(url, { waitUntil: 'load', timeout: 45000 })
  await page.locator('h1').waitFor()
  assert.equal(await page.locator('video').count(), 0)
  assert.deepEqual(videoRequests, [])
  if (!fail && !options.reducedMotion)
    console.log(
      'Navigation',
      await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0]
        return {
          response: nav.responseStart,
          interactive: nav.domInteractive,
          load: nav.loadEventEnd,
          paint: performance.getEntriesByType('paint').map((p) => p.startTime),
          media: performance
            .getEntriesByType('resource')
            .filter((e) => e.name.includes('home-v3/'))
            .map((e) => [e.startTime, e.duration]),
        }
      }),
    )
  return page
}
async function audit(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const report = await new AxeBuilder({ page }).analyze()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const v of report.violations)
    violations.push([v.id, v.nodes.map((n) => n.target), v.nodes[0].failureSummary])
}
async function layout(page, width, name) {
  await page.evaluate(() =>
    Promise.all(
      [...document.images].map((i) => {
        i.loading = 'eager'
        return i.decode()
      }),
    ),
  )
  const result = await page.evaluate(() => {
    const root = document.documentElement
    const cropped = [...document.querySelectorAll('h1,h2,h3,p,article,button,a,li')].filter(
      (el) =>
        el.clientWidth && el.scrollWidth > el.clientWidth + 1 && !el.classList.contains('skip'),
    )
    return [root.scrollWidth, cropped.map((el) => el.className + ' ' + el.textContent.slice(0, 30))]
  })
  console.log('Layout', width, result)
  assert.equal(result[0], width)
  assert.deepEqual(result[1], [])
  assert(
    await page
      .locator('.fx-scene img')
      .evaluate(
        (image) =>
          image.naturalWidth === 1600 &&
          image.naturalHeight === 900 &&
          image.clientWidth <= image.naturalWidth &&
          image.clientHeight <= image.naturalHeight,
      ),
    'Expected the full-resolution landscape image without upscaling',
  )
  if (name) await page.screenshot({ path: out + '/' + name + '.png', fullPage: true })
}
async function verifyHeadlines(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const start = new Date()
  await page.clock.install({ time: start })
  await page.clock.pauseAt(new Date(start.getTime() + 1000))
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  const active = page.locator('.fx-headline-lines > [aria-hidden="false"]')
  const original = 'Global markets.\nInfinite possibilities.'
  assert.equal(await active.innerText(), original)
  // Verify that every variant fits the same layout, even on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 844 })
  const actionTop = () =>
    page.locator('.fx-actions').evaluate((el) => el.getBoundingClientRect().top)
  const initialTop = await actionTop()
  await page.clock.runFor(4000)
  assert.equal(await active.innerText(), original)
  const remainingHeadlines = [
    'One platform.\nSix asset classes.',
    'Explore markets.\nFind your focus.',
    'Market insights.\nA wider view.',
    'Trading tools.\nMake your next move.',
    original,
  ]
  for (const [index, line] of remainingHeadlines.entries()) {
    await page.clock.runFor(index === 0 ? 1000 : 5000)
    assert.equal(await active.innerText(), line)
    assert.equal(await actionTop(), initialTop)
  }

  assert.equal(await page.locator('.fx-hero-eyebrow button').count(), 0)
  await page.clock.runFor(5000)
  assert.equal(await active.innerText(), 'One platform.\nSix asset classes.')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.runFor(5000)
  assert.equal(await active.innerText(), 'Explore markets.\nFind your focus.')
  await page.context().close()
}

async function verify(browser) {
  console.log('Chrome', browser.version())
  const p = await load(browser, { viewport: { width: 1440, height: 900 } })
  assert.equal(await p.locator('h1').count(), 1)
  assert.deepEqual(
    await p.locator('.fx-content section').evaluateAll((nodes) => nodes.map((n) => n.id)),
    ['markets', 'accounts', 'platforms', 'partners', 'academy', 'tools', 'about'],
  )
  assert.equal(await p.locator('#markets article').count(), 6)
  await p.locator('.fx-scene img').evaluate((image) => image.decode())
  assert.equal(await p.locator('.fx-scene video').count(), 0)
  await p.waitForTimeout(500)
  const button = (name) => p.getByRole('button', { name, exact: true })
  const scene = await p.locator('.fx-scene').boundingBox()
  assert(scene)
  await p.mouse.move(scene.x + scene.width * 0.75, scene.y + scene.height * 0.5)
  assert.equal(await p.locator('.fx-scene button').count(), 0)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await p.locator('.fx-scene img').evaluate((image) => image.naturalWidth), 1600)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await button('Markets').focus()
  await p.keyboard.press('ArrowDown')
  await p.waitForFunction(() => document.activeElement.textContent === 'Markets overview')
  await p.keyboard.press('Escape')
  assert(await button('Markets').evaluate((el) => el === document.activeElement))
  await button('Login').click()
  await p.locator('dialog[open]').waitFor()
  assert.equal(await p.getByRole('dialog', { name: 'Log in' }).getByLabel('Email address').count(), 1)
  await p.keyboard.press('Escape')
  assert(await button('Login').evaluate((el) => el === document.activeElement))
  await button('Open Account').click()
  const signup = p.getByRole('dialog', { name: 'Create your account' })
  const loginDialog = p.getByRole('dialog', { name: 'Log in' })
  await loginDialog.getByLabel('Password', { exact: true }).fill('test-password')
  await loginDialog.getByRole('button', { name: 'Show password' }).click()
  assert.equal(await loginDialog.getByLabel('Password', { exact: true }).getAttribute('type'), 'text')
  await loginDialog.getByRole('button', { name: 'Hide password' }).click()
  await loginDialog.getByRole('button', { name: 'Sign up' }).click()
  await signup.waitFor()
  assert.equal(await signup.getByLabel('Full name').count(), 1)
  assert.equal(await signup.getByRole('button', { name: 'Sign up with Google' }).count(), 1)
  await signup.getByRole('button', { name: 'Log in' }).click()
  await loginDialog.waitFor()
  await loginDialog.getByRole('button', { name: 'Sign up' }).click()
  await signup.waitFor()
  await button('Close').click()
  await button('Get started with Fox Prime').click()
  await loginDialog.waitFor()
  assert.match(await loginDialog.innerText(), /Fox Prime/)
  await loginDialog.getByRole('button', { name: 'Sign up' }).click()
  await signup.waitFor()
  assert.match(await signup.innerText(), /Fox Prime/)
  await button('Close').click()
  assert(await button('Get started with Fox Prime').evaluate((el) => el === document.activeElement))
  await p.waitForTimeout(350)
  console.log('Desktop, localhost lab', await p.evaluate(() => window.metrics))
  await p.mouse.move(1, 1)
  await layout(p, 1440, 'desktop')
  const cardIcons = await p.locator('.fx-home-icon').evaluateAll((images) =>
    images.map((image) => ({
      source: image.getAttribute('src'),
      width: image.naturalWidth,
      mask: getComputedStyle(image).maskImage,
      blend: getComputedStyle(image).mixBlendMode,
    })),
  )
  assert.equal(cardIcons.length, 15)
  for (const icon of cardIcons) {
    assert.match(icon.source, /^\/foxnance\/home-icons\/[a-z0-9-]+\.webp$/)
    assert.equal(icon.width, 600)
    assert.equal(icon.mask, 'none')
    assert.equal(icon.blend, 'normal')
  }
  await audit(p)
  await button('Company').click()
  await p.keyboard.press('Escape')
  assert(await button('Company').evaluate((el) => el === document.activeElement))
  await button('Company').click()
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Legal documents' }).click()
  await p.waitForURL(url + 'company/legal-documents')
  await p.goBack()
  await p.waitForURL(url)
  for (const [text, id] of [
    ['Explore Markets', 'markets'],
    ['Start Trading', 'accounts'],
  ]) {
    await p.getByRole('link', { name: text, exact: true }).click()
    await p.waitForURL(url + '#' + id)
  }
  await p.getByRole('link', { name: 'Compare all accounts' }).click()
  await p.waitForURL(url + 'accounts/compare')
  assert.equal(await p.locator('tbody tr').count(), 4)
  await p.goBack()
  await p.waitForURL(url + '#accounts')
  for (const control of await p.locator('.fx-card button, footer button').all()) {
    await control.click()
    await p.locator('dialog[open] h2').waitFor()
    await p.keyboard.press('Escape')
  }
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  for (const width of [320, 375, 430, 641, 701, 768, 900, 1024, 1120, 1280, 1920]) {
    await p.setViewportSize({ width, height: 900 })
    await layout(p, width, width === 768 ? 'tablet' : undefined)
    if (width === 320) {
      await button('Open Account').click()
      assert(await p.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth))
      await p.keyboard.press('Escape')
    }
  }
  await p.context().close()
  const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  const m = await load(browser, mobile)
  await m.locator('.fx-scene img').evaluate((image) => image.decode())
  await m.waitForTimeout(500)
  await m.locator('.fx-toggle').tap()
  await m.getByRole('button', { name: 'Platforms', exact: true }).tap()
  await m.locator('dialog').getByRole('link', { name: 'MetaTrader 5' }).tap()
  await m.waitForURL('**/platforms/metatrader-5')
  await m.goBack()
  await m.waitForURL(url)
  await m.locator('.fx-toggle').tap()
  await m.locator('dialog a[href="/academy"]').tap()
  await m.waitForURL(url + 'academy')
  await m.getByRole('heading', { name: 'Learn. Trade. Grow.' }).waitFor()
  await m.goBack()
  await m.waitForURL(url)
  await m.waitForTimeout(600)
  console.log('Mobile, localhost lab', await m.evaluate(() => window.metrics))
  await m.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await layout(m, 390, 'mobile')
  await audit(m)
  await m.context().close()
  const reduced = await load(browser, { ...mobile, reducedMotion: 'reduce' })
  assert.equal(await reduced.locator('.fx-scene video, .fx-scene button').count(), 0)
  assert.equal(await reduced.locator('.fx-scene img').evaluate((image) => image.naturalWidth), 1600)
  await reduced.context().close()
  const failed = await load(browser, mobile, true)
  await failed.locator('.fx-scene img').waitFor({ state: 'detached' })
  assert.equal(await failed.locator('video').count(), 0)
  assert(await failed.getByRole('heading', { level: 1 }).isVisible())
  await failed.context().close()
  console.log('Console errors', errors, 'Accessibility violations', JSON.stringify(violations))
  assert.deepEqual(errors, [])
  assert.equal(violations.length, 0)
}
const server = await preview({
  preview: { host: '127.0.0.1', port: 4183, strictPort: true, open: false },
})
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  await verify(browser)
  await verifyHeadlines(browser)
} finally {
  await browser?.close()
  await server.close()
}
