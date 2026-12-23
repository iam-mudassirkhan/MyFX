import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { createServer } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
process.env.VITE_ECONOMIC_CALENDAR_ENDPOINT = '/api/economic-calendar'
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const server = await createServer({ server: { host: '127.0.0.1', port: 4197, strictPort: true } })
const near = (actual, expected) => assert(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`)

try {
  const { calculate, exampleInputs } = await server.ssrLoadModule('/src/data/tradingCalculations.ts')
  const { parseCalendarFeed, calendarDate } = await server.ssrLoadModule('/src/data/economicCalendar.ts')
  const run = (kind, changes = {}) => calculate(kind, { ...exampleInputs, ...changes })
  near(run('profit-loss').amount, 50)
  near(run('profit-loss', { direction: 'sell' }).amount, -50)
  near(run('profit-loss', { exit: '1.1' }).amount, 0)
  near(run('margin').amount, 550)
  near(run('pip').amount, 1)
  near(run('pip', { pair: 'USD/JPY', account: 'USD', rate: '0.0067' }).amount, 0.67)
  near(run('position-size').amount, 20000)
  assert.equal(run('margin', { leverage: '0' }).ok, false)
  assert.equal(run('position-size', { riskPercent: '101' }).ok, false)
  assert.equal(run('pip', { pair: 'USD/JPY' }).ok, false)
  assert.equal(run('profit-loss', { units: '' }).ok, false)
  const now = new Date().toISOString()
  const fixture = { source: 'Test provider', updatedAt: now, events: [{ id: 'test-1', time: now, currency: 'USD', title: 'Test event', impact: 'high', actual: null, forecast: '2%', previous: '1%' }] }
  assert.equal(parseCalendarFeed(fixture).events.length, 1)
  assert.throws(() => parseCalendarFeed({ ...fixture, events: [{ ...fixture.events[0], time: 'invalid' }] }))
  assert.throws(() => parseCalendarFeed({ ...fixture, events: [...fixture.events, ...fixture.events] }))
  assert.equal(calendarDate(new Date('2026-01-01T00:30:00Z'), 'America/New_York'), '2025-12-31')

  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ timezoneId: 'UTC' })
    await page.route('**/external-embedding/embed-widget-*.js', route => route.abort())
    let response = { status: 200, json: fixture }
    await page.route('**/api/economic-calendar', (route) => route.fulfill(response))
    await page.goto('http://127.0.0.1:4197/tools/economic-calendar')
    await page.getByText('Source · Test provider').waitFor()
    await page.getByRole('cell', { name: 'Test event' }).waitFor()
    response = { status: 503, body: 'Unavailable' }
    await page.getByRole('button', { name: 'Refresh calendar' }).click()
    await page.getByText('Refresh failed. Showing the last available data.').waitFor()
    await page.getByRole('cell', { name: 'Test event' }).waitFor()
    response = { status: 200, json: { ...fixture, updatedAt: '2020-01-01T00:00:00Z' } }
    await page.getByRole('button', { name: 'Refresh calendar' }).click()
    await page.getByText('The latest available data may be out of date.').waitFor()
    response = { status: 200, json: { invalid: true } }
    await page.getByRole('button', { name: 'Refresh calendar' }).click()
    await page.getByText('Refresh failed. Showing the last available data.').waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('heading', { name: 'Test event' }).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.close()
  } finally {
    await browser.close()
  }
  console.log('Trading calculations and mocked calendar provider checks passed')
} finally {
  await server.close()
}
