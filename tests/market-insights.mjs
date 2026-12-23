import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { createServer } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
process.env.VITE_MARKET_NEWS_ENDPOINT = '/api/market-news'
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const server = await createServer({ server: { host: '127.0.0.1', port: 4199, strictPort: true } })
const now = new Date().toISOString()
const article = { id: 'one', category: 'forex', title: 'Example currency headline', summary: 'Test summary.', source: 'Test publisher', publishedAt: now, url: 'https://example.com/article' }
const fixture = { source: 'Test provider', updatedAt: now, articles: [article, { ...article, id: 'two', category: 'metals', title: 'Example metals headline' },
  { ...article, id: 'three', category: 'commodities', title: 'Example energy headline' },
  { ...article, id: 'four', category: 'crypto', title: 'Example crypto headline' }] }

try {
  const { parseMarketNewsFeed, marketInsights } = await server.ssrLoadModule('/src/data/marketInsights.ts')
  assert.equal(marketInsights.length, 5)
  assert.equal(parseMarketNewsFeed(fixture).articles.length, 4)
  for (const changes of [{ url: 'javascript:alert(1)' }, { url: 'http://example.com' }, { url: 'https://user:pass@example.com' }, { category: ['forex'] }, { publishedAt: 'invalid' }]) {
    assert.throws(() => parseMarketNewsFeed({ ...fixture, articles: [{ ...article, ...changes }] }))
  }
  assert.throws(() => parseMarketNewsFeed({ ...fixture, articles: [article, article] }))
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ timezoneId: 'UTC', reducedMotion: 'reduce' })
    let response = { status: 200, json: fixture }
    await page.route('**/api/market-news', route => route.fulfill(response))
    await page.goto('http://127.0.0.1:4199/tools/market-news-and-analysis')
    await page.getByText('Source · Test provider').waitFor()
    const updates = page.locator('#market-updates')
    await updates.getByRole('link', { name: /Example currency headline/ }).waitFor()
    await page.getByLabel('Filter by market').selectOption('metals')
    assert.equal(await updates.getByRole('link', { name: /Example currency headline/ }).count(), 0)
    await updates.getByRole('link', { name: /Example metals headline/ }).waitFor()
    await page.getByRole('button', { name: 'Metals outlook' }).click()
    assert.equal(await page.getByRole('button', { name: 'Metals outlook' }).getAttribute('aria-pressed'), 'true')
    await page.locator('#insight-detail').getByRole('heading', { name: 'Metals outlook' }).waitFor()
    await page.locator('#insight-detail').getByRole('link', { name: /World Gold Council/ }).waitFor()
    await page.getByRole('button', { name: 'Global indices' }).focus()
    await page.keyboard.press('Enter')
    await page.locator('#insight-detail').getByRole('heading', { name: 'Global indices' }).waitFor()
    for (const [name, headline, category] of [['Commodities outlook', 'Example energy headline', 'commodities'], ['Crypto outlook', 'Example crypto headline', 'crypto']]) {
      await page.getByRole('button', { name }).click()
      const detail = page.locator('#insight-detail')
      await detail.getByRole('heading', { name }).waitFor()
      await detail.getByRole('heading', { name: 'Key drivers' }).waitFor()
      await detail.getByRole('heading', { name: 'What to watch' }).waitFor()
      await detail.getByRole('link', { name: new RegExp(headline) }).waitFor()
      await page.getByLabel('Filter by market').selectOption(category)
      await page.locator('#market-updates').getByRole('link', { name: new RegExp(headline) }).waitFor()
    }
    await page.getByLabel('Filter by market').selectOption('metals')
    response = { status: 503, body: 'Unavailable' }
    await page.getByRole('button', { name: 'Refresh news' }).click()
    await page.getByText('Refresh failed. Showing the last available news.').waitFor()
    await page.getByRole('link', { name: /Example metals headline/ }).waitFor()
    response = { status: 200, json: { ...fixture, updatedAt: '2020-01-01T00:00:00Z' } }
    await page.getByRole('button', { name: 'Refresh news' }).click()
    await page.getByText('The latest available news may be out of date.').waitFor()
    response = { status: 200, json: { ...fixture, updatedAt: '2099-01-01T00:00:00Z' } }
    await page.getByRole('button', { name: 'Refresh news' }).click()
    await page.getByText('Refresh failed. Showing the last available news.').waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.close()
  } finally {
    await browser.close()
  }
  console.log('Market insights guides and mocked news feed checks passed')
} finally {
  await server.close()
}
