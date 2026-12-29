/* global process, console, document, window, localStorage */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { mkdirSync, readFileSync } from 'node:fs'
const req = createRequire(resolve('.tools/package.json'))
process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('.tools/browsers')
const { chromium, firefox, webkit } = req('playwright-core')
const name = process.argv[3] || 'chrome'
const base = process.argv[2] || 'http://127.0.0.1:5258'
const out = '.tools/qa/reports'
mkdirSync(out, { recursive: true })
function parseCsv(input) {
  const rows = []
  let row = [],
    cell = '',
    quoted = false
  for (let i = 0, s = input.replace(/^\uFEFF/, ''); i < s.length; i++) {
    const c = s[i]
    if (c === '"') {
      if (quoted && s[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && c === ',') {
      row.push(cell)
      cell = ''
    } else if (!quoted && (c === '\r' || c === '\n')) {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  assert.equal(quoted, false)
  if (cell || row.length) rows.push([...row, cell])
  return rows
}
const browser = await (name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium).launch(
  ['chrome', 'msedge'].includes(name) ? { channel: name } : {},
)
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 950 },
    reducedMotion: 'reduce',
    hasTouch: name === 'chrome',
  })
  p.setDefaultTimeout(name === 'webkit' ? 30000 : 10000)
  await p.route('https://**/*', (r) => r.abort())
  await p.goto(base + '/sign-in')
  await p.getByLabel('Email address').fill('client@foxnance.com')
  await p.getByLabel('Password', { exact: true }).fill('123456')
  await p.getByRole('button', { name: 'Log in', exact: true }).click()
  await p.locator('.portal-accounts table').waitFor()
  for (const width of [320, 390, 768, 800, 820, 821, 822, 834, 900, 1024, 1160, 1440, 2560]) {
    await p.setViewportSize({ width, height: 950 })
    const d = await p.locator('.portal-accounts').evaluate((e) => ({
      panel: e.clientWidth,
      table: e.querySelector('table').getBoundingClientRect().width,
      page: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }))
    assert.ok(d.table <= d.panel + 1 && d.page <= d.viewport + 1, JSON.stringify(d))
    if (name === 'chrome' && width === 821) await p.screenshot({ path: out + '/accounts-after-821.png' })
  }
  await p.setViewportSize({ width: 1440, height: 950 })
  const state = () =>
    p.evaluate(() => Object.entries(localStorage).filter(([k]) => /financial|accounts|partner|kyc/.test(k)))
  const before = await state()
  await p.locator('.portal-accounts table a').first().click()
  await p.getByRole('link', { name: 'Account statement', exact: true }).click()
  await p.getByRole('button', { name: 'Preview report' }).waitFor()
  await p.waitForFunction(() => {
    const scope = Array.from(document.querySelectorAll('label')).find((el) => el.textContent?.includes('Report scope'))
    const select = scope?.querySelector('select')
    return select && select.value !== 'all-live'
  })
  await p.goBack()
  await p.getByRole('link', { name: 'View transaction history' }).waitFor()
  await p.goto(base + '/client/reports/account-statement?accountId=foreign')
  await p.getByRole('button', { name: 'Preview report' }).click()
  await p.getByRole('alert').waitFor()
  await p.goto(base + '/client/reports/account-statement')
  await p.getByRole('button', { name: 'Preview report' }).click()
  await p.getByText('Opening balance', { exact: true }).waitFor()
  await p.getByText('Unavailable', { exact: true }).first().waitFor()
  for (const width of [320, 390, 768, 821, 1024, 1440, 2560]) {
    await p.setViewportSize({ width, height: 950 })
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false)
  }
  await p.setViewportSize({ width: 1440, height: 950 })
  await p.getByLabel('Date range').focus()
  await p.keyboard.press('Tab')
  assert.equal(await p.getByLabel('From (UTC)').evaluate((e) => e === document.activeElement), true)
  if (name === 'chrome') {
    await p.addScriptTag({ path: req.resolve('axe-core/axe.min.js') })
    const violations = await p.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        })
      ).violations.map((v) => v.id),
    )
    assert.deepEqual(violations, [])
    await p.getByRole('heading', { name: 'Reports & Statements' }).click()
    for (const width of [390, 768, 1440]) {
      await p.setViewportSize({ width, height: 950 })
      await p.screenshot({ path: out + '/statement-' + width + '.png', fullPage: true })
    }
  }
  const csvDownload = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Download CSV' }).click()
  const csv = await csvDownload
  await csv.saveAs(out + '/statement.csv')
  const statementCsv = readFileSync(out + '/statement.csv', 'utf8')
  assert.ok(statementCsv.includes('Account Statement') && statementCsv.includes('Report currency'))
  assert.ok(statementCsv.includes('DEMO — SIMULATED DATA — NOT AN OFFICIAL FINANCIAL STATEMENT'))
  const pdfDownload = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Download PDF' }).click()
  const pdf = await pdfDownload
  await pdf.saveAs(out + '/statement.pdf')
  const statementPdf = readFileSync(out + '/statement.pdf', 'utf8')
  assert.ok(statementPdf.startsWith('%PDF-1.4'))
  assert.ok(statementPdf.includes('DEMO \\227 SIMULATED DATA \\227 NOT AN OFFICIAL FINANCIAL STATEMENT'))
  await p.getByLabel('From (UTC)').fill('2026-12-31')
  await p.getByLabel('To (UTC)').fill('2025-01-01')
  assert.ok(await p.getByRole('button', { name: 'Download PDF' }).isDisabled())
  await p.getByRole('button', { name: 'Preview report' }).click()
  await p.getByRole('alert').waitFor()
  for (const type of [
    'transactions',
    'deposits',
    'withdrawals',
    'transfers',
    'trading-performance',
    'commissions',
    'referrals',
    'sub-affiliates',
  ]) {
    console.log('Checking report route', type)
    await p.goto(base + '/client/reports/' + type)
    await p.getByRole('button', { name: 'Preview report' }).click()
    await p.locator('.report-preview h2').waitFor()
    await p.reload()
    await p.getByRole('button', { name: 'Preview report' }).waitFor()
  }
  await p.goto(base + '/client/reports/commissions')
  await p.getByRole('button', { name: 'Preview report' }).click()
  await p.getByText('1793.25 USD', { exact: true }).waitFor()
  if (name === 'chrome') {
    const previewRows = []
    for (;;) {
      previewRows.push(
        ...(await p
          .locator('.report-preview tbody tr')
          .evaluateAll((rows) =>
            rows.map((row) => Array.from(row.querySelectorAll('td'), (cell) => cell.textContent || '')),
          )),
      )
      const next = p.getByRole('button', { name: 'Next', exact: true })
      if (await next.isDisabled()) break
      await next.click()
    }
    const csv = p.waitForEvent('download')
    await p.getByRole('button', { name: 'Download CSV' }).click()
    await (await csv).saveAs(out + '/commissions.csv')
    const pdf = p.waitForEvent('download')
    await p.getByRole('button', { name: 'Download PDF' }).click()
    await (await pdf).saveAs(out + '/commissions.pdf')
    const content = readFileSync(out + '/commissions.csv', 'utf8')
    assert.ok(content.includes('1793.25 USD') && content.includes('CM-8042') && content.includes('CM-8001'))
    assert.ok(!content.includes('@'))
    const [headers, ...exported] = parseCsv(content)
    const start = headers.indexOf('Reference')
    assert.ok(start > 0)
    assert.deepEqual(
      exported.map((row) => row.slice(start)),
      previewRows,
    )
    assert.equal(new Set(previewRows.map((row) => row[0])).size, previewRows.length)
    const pdfText = readFileSync(out + '/commissions.pdf', 'utf8')
    assert.ok(Number(pdfText.match(/\/Type \/Pages \/Count (\d+)/)?.[1]) > 1)
    for (const row of previewRows) assert.ok(pdfText.includes('(' + row[0] + ')'), row[0])
    assert.ok(pdfText.includes('1793.25 USD') && pdfText.includes('NOT AN OFFICIAL FINANCIAL STATEMENT'))
    const previousGenerated = await p.locator('.report-preview').getByText(/^Generated /).textContent()
    await p.getByLabel('Status').selectOption('Paid')
    await p.getByRole('button', { name: 'Preview report' }).click()
    await p.waitForFunction(previous => Array.from(document.querySelectorAll('.report-preview p')).some(p => p.textContent?.startsWith('Generated ') && p.textContent !== previous), previousGenerated)
    await p.waitForFunction(() => {
      const rows = Array.from(document.querySelectorAll('.report-preview tbody tr'))
      return rows.length > 0 && rows.every((row) => row.children[6]?.textContent === 'Paid')
    })
    assert.ok(await p.getByRole('button', { name: 'Previous', exact: true }).isDisabled())
  }
  await p.setViewportSize({ width: 390, height: 844 })
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false)
  assert.deepEqual(await state(), before)
  console.log(name, 'report workflow passed')
} finally {
  await browser.close()
}
