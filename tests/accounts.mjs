import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { createServer, preview } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium, firefox, webkit } = requireTool('playwright-core')
const { AxeBuilder } = requireTool('@axe-core/playwright')
const output = '.tools/qa'
mkdirSync(output, { recursive: true })
const dev = process.env.ACCOUNTS_DEV === '1'
const server = process.env.BASE_URL
  ? null
  : dev
    ? await createServer({ server: { host: '127.0.0.1', port: 5174, strictPort: true } })
    : await preview({ preview: { host: '127.0.0.1', port: 4191, strictPort: true } })
if (dev && server) await server.listen()
const base = process.env.BASE_URL || (dev ? 'http://127.0.0.1:5174' : 'http://127.0.0.1:4191')
const names = ['Fox Start', 'Fox Edge', 'Fox Prime', 'Fox Raw']
const deposits = ['$10', '$100', '$500', '$2,000']
const issues = []

function layoutIssues() {
  const result = []
  if (document.documentElement.scrollWidth > innerWidth) result.push('page overflow')
  for (const element of document.querySelectorAll(
    'h1,h2,h3,p,.account-badge,.account-glass,.account-hero > div',
  )) {
    if (element.clientWidth && element.scrollWidth > element.clientWidth + 1)
      result.push(element.className || element.tagName)
  }
  for (const card of document.querySelectorAll('.account-glass')) {
    const title = card.querySelector('h3').getBoundingClientRect()
    const art = card.querySelector('img').getBoundingClientRect()
    const badge = card.querySelector('.account-badge')?.getBoundingClientRect()
    if (title.right > art.left + 1 && title.top < art.bottom && title.bottom > art.top)
      result.push('title/art overlap')
    if (badge && badge.bottom > art.top + 1) result.push('badge/art overlap')
  }
  return result
}

async function verify(browser, engine, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile && engine !== 'firefox',
    deviceScaleFactor: mobile ? 3 : 1,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => issues.push([engine, error.message]))
  page.on('console', (msg) => {
    if (msg.type() === 'error') issues.push([engine, msg.text()])
  })
  page.on('response', (response) => {
    if (response.status() >= 400) issues.push([engine, response.status(), response.url()])
  })
  const requests = []
  page.on('request', (request) => requests.push(request.url()))
  const trigger = page.getByRole('button', { name: 'Accounts', exact: true })
  const menu = async () => {
    if (mobile) {
      await page.locator('.fx-toggle').tap()
      await trigger.tap()
    } else await trigger.press('ArrowDown')
  }
  const activate = async (locator) => (mobile ? locator.tap() : locator.press('Enter'))
  try {
    await page.goto(base + '/accounts')
    await page.locator('.account-hero img').evaluate((image) => image.decode())
    assert.match(await page.title(), /Trading accounts/)
    assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/)
    assert.deepEqual(await page.locator('.account-glass h3').allTextContents(), names)
    assert.deepEqual(await page.locator('.account-glass > strong').allTextContents(), deposits)
    assert.equal(
      await page.locator('.account-featured .account-badge').innerText(),
      'Featured Account',
    )
    assert.equal(await page.locator('video').count(), 0)
    assert(!requests.some((url) => url.includes('fox-hero')))
    for (const image of await page.locator('.account-glass img').all()) {
      await image.evaluate((i) => {
        i.loading = 'eager'
        return i.decode()
      })
      assert.equal(await image.evaluate((i) => i.naturalWidth), 131)
    }
    assert.deepEqual(await page.locator('tbody th').allTextContents(), names)
    assert.deepEqual(
      await page.locator('tbody td:last-child').allTextContents(),
      Array(4).fill('1:500'),
    )
    const scan = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(
      scan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      [],
    )
    const checkOverviewScroll = async () => {
      await menu()
      await activate(page.getByRole('link', { name: 'Accounts overview', exact: true }))
      await page.waitForURL(base + '/#accounts')
      await page.waitForFunction(() => {
        const section = document.querySelector('#accounts')
        return section && Math.abs(section.getBoundingClientRect().top) < 120
      })
    }
    await checkOverviewScroll()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await checkOverviewScroll()
    await activate(page.locator('footer').getByRole('link', { name: 'Accounts', exact: true }))
    await page.waitForURL(base + '/accounts')
    await menu()
    const compareMenuLink = page.locator('.fx-options').getByRole('link', { name: 'Compare accounts', exact: true })
    assert.equal(await compareMenuLink.getAttribute('href'), '/accounts/compare')
    if (!mobile) {
      await trigger.evaluate((button) => {
        button.focus()
        button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
        button.parentElement.querySelector('a[href="/accounts/compare"]').focus()
      })
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert(await compareMenuLink.evaluate((link) => link === document.activeElement))
    }
    await activate(compareMenuLink)
    await page.waitForURL(base + '/accounts/compare')
    assert.equal(await page.locator('h1').innerText(), 'Compare your\naccount options.')
    await page.goBack()
    await page.waitForURL(base + '/accounts')
    if (!mobile) {
      await trigger.hover()
      await page.locator('.fx-options').getByRole('link', { name: 'Compare accounts', exact: true }).click()
      await page.waitForURL(base + '/accounts/compare')
      assert.equal(await page.locator('h1').innerText(), 'Compare your\naccount options.')
      await page.goBack()
      await page.waitForURL(base + '/accounts')
    }
    await menu()
    if (!mobile) {
      await page.waitForFunction(() => document.activeElement?.textContent === 'Accounts overview')
      assert.equal(
        await page.evaluate(() => document.activeElement.textContent),
        'Accounts overview',
      )
      await page.keyboard.press('Escape')
      assert(await trigger.evaluate((el) => el === document.activeElement))
      await trigger.hover()
      await page.locator('.fx-options').waitFor()
      const menuBox = await page.locator('.fx-options').boundingBox()
      await page.mouse.move(menuBox.x + 20, menuBox.y + 10, { steps: 4 })
      await page.waitForTimeout(220)
      assert.equal(await page.locator('.fx-options').count(), 1)
      await page.screenshot({ path: `${output}/accounts-dropdown.png` })
      await page.mouse.click(10, 10)
      assert.equal(await page.locator('.fx-options').count(), 0)
    } else await page.locator('dialog').getByRole('button', { name: 'Close' }).tap()
    await menu()
    const conditionsLink = page.locator('.fx-options').getByRole('link', { name: 'Trading conditions', exact: true })
    if (await conditionsLink.count()) {
      await activate(conditionsLink)
      await page.waitForURL(base + '/accounts/trading-conditions')
      await page.goBack()
      await page.waitForURL(base + '/accounts')
    } else {
      await activate(page.locator('.fx-options').getByRole('button', { name: 'Trading conditions', exact: true }))
      await page.locator('dialog[open]').waitFor()
      assert.match(await page.locator('dialog p').innerText(), /pending confirmation/)
      await page.keyboard.press('Escape')
    }
    await page.getByRole('link', { name: 'Compare accounts', exact: true }).click()
    await page.waitForURL(base + '/accounts/compare')
    assert.equal(await page.locator('h1').innerText(), 'Compare your\naccount options.')
    assert.deepEqual(await page.locator('thead th').allTextContents(), [
      'Account',
      'Min. deposit',
      'Max leverage',
      'Spreads',
      'Commission',
    ])
    assert.deepEqual(
      await page.locator('tbody td:last-child').allTextContents(),
      Array(4).fill('Pending'),
    )
    assert.deepEqual(await page.locator('tbody td:first-of-type').allTextContents(), deposits)
    const compareScan = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(
      compareScan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      [],
    )
    await page.getByRole('link', { name: 'View accounts', exact: true }).click()
    await page.waitForURL(base + '/accounts')
    for (let i = 0; i < names.length; i++) {
      await activate(page.getByRole('link', { name: 'View account ' + names[i] }))
      await page.waitForURL(base + '/accounts/compare#fox-' + names[i].slice(4).toLowerCase())
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        'fox-' + names[i].slice(4).toLowerCase(),
      )
      await page.goBack()
      await page.waitForURL(base + '/accounts')
    }
    if (!mobile) {
      await page.evaluate(() => document.activeElement?.blur())
      const prime = page.locator('.account-featured')
      await prime.hover()
      const box = await prime.boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.waitForTimeout(350)
      assert.notEqual(await prime.evaluate((el) => getComputedStyle(el).transform), 'none')
      assert(await prime.evaluate((el) => !!el.style.getPropertyValue('--spot-x')))
      await page.screenshot({ path: `${output}/accounts-prime-hover.png` })
      await page.locator('.account-glass').first().hover()
      await page.waitForTimeout(350)
      await page.screenshot({ path: `${output}/accounts-start-hover.png` })
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (!mobile) {
      await page.locator('.account-featured').hover()
      assert.equal(
        await page.locator('.account-featured').evaluate((el) => getComputedStyle(el).transform),
        'none',
      )
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const widths =
      process.env.ACCOUNTS_QUICK === '1'
        ? [320, 390, 768, 1120, 1440]
        : mobile
          ? [320, 390, 430, 600, 768, 844]
          : engine === 'chrome'
            ? [
                ...new Set([
                  ...Array.from({ length: 225 }, (_, i) => 320 + i * 10),
                  321,
                  375,
                  385,
                  391,
                  641,
                  699,
                  701,
                  759,
                  761,
                  899,
                  901,
                  999,
                  1001,
                  1099,
                  1101,
                  1119,
                  1121,
                  1201,
                  1299,
                ]),
              ]
            : [320, 390, 600, 760, 761, 768, 1000, 1100, 1120, 1366, 1440, 1920, 2560]
    for (const route of ['/accounts', '/accounts/compare']) {
      await page.goto(base + route)
      for (const width of widths) {
        await page.setViewportSize({ width, height: mobile && width === 844 ? 390 : 900 })
        const found = await page.evaluate(layoutIssues)
        if (found.length) issues.push([engine, route, width, found])
      }
      if (engine === 'chrome' && !mobile) {
        for (const width of [390, 768, 1366, 1440, 2560]) {
          await page.setViewportSize({ width, height: 900 })
          await page.evaluate(() => {
            window.scrollTo({ top: 0, behavior: 'instant' })
            for (const image of document.images) image.loading = 'eager'
          })
          await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
          await page.screenshot({
            path: `${output}${route === '/accounts' ? '/accounts' : '/accounts-compare'}-${width}.png`,
            fullPage: true,
          })
        }
      }
    }
    await page.setViewportSize({ width: 320, height: 700 })
    const scrollable = await page.locator('.account-table-compare').evaluate((el) => {
      el.scrollLeft = el.scrollWidth
      return el.scrollLeft > 0
    })
    assert(scrollable)
    if (engine === 'chrome' && mobile) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page
        .locator('.account-table-compare')
        .screenshot({ path: `${output}/accounts-compare-mobile-scrolled.png` })
    }
    await page.evaluate(() => {
      const nodes = [
        ...document.querySelectorAll(
          'header button,main h1,main h2,main h3,main p,main th,main td,main a,footer a',
        ),
      ]
      const sizes = nodes.map((node) => parseFloat(getComputedStyle(node).fontSize))
      nodes.forEach((node, index) => {
        node.style.fontSize = sizes[index] * 1.25 + 'px'
      })
    })
    assert.deepEqual(await page.evaluate(layoutIssues), [])
    console.log(engine, mobile ? 'touch' : 'desktop', widths.length, 'widths passed')
  } finally {
    await context.close()
  }
}

try {
  for (const [engine, type, options] of [
    ['chrome', chromium, { channel: 'chrome' }],
    ['edge', chromium, { channel: 'msedge' }],
    ['firefox', firefox, {}],
    ['webkit', webkit, {}],
  ]) {
    if (process.env.ACCOUNTS_ENGINE && process.env.ACCOUNTS_ENGINE !== engine) continue
    const browser = await type.launch(options)
    try {
      await verify(browser, engine, false)
      await verify(browser, engine, true)
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(issues, [])
} finally {
  await server?.close()
}
