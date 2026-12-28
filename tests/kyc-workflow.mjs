import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { mkdirSync, existsSync } from 'node:fs'
const req = createRequire(new URL('../.tools/package.json', import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.tools/browsers')
const { chromium, firefox, webkit } = req('playwright-core')
const { AxeBuilder } = req('@axe-core/playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:4185'
const out = '.tools/qa/kyc'
mkdirSync(out, { recursive: true })
async function login(page) {
  await page.goto(base + '/sign-in')
  await page.getByLabel('Email address').fill('client@foxnance.com')
  await page.getByLabel('Password', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL('**/client/dashboard')
}
async function heading(page, name) { await page.getByRole('heading', { name, exact: true }).first().waitFor() }
async function click(page, name) { await page.getByRole('button', { name, exact: true }).click() }
async function noOverflow(page) {
  await page.waitForTimeout(350)
  const [a, b] = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth])
  assert.ok(b <= a + 1, a + '/' + b)
}
for (const name of process.argv.slice(3).length ? process.argv.slice(3) : ['chrome']) {
  const engine = name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium
  if (engine !== chromium && !existsSync(engine.executablePath())) { console.log(name, 'unavailable'); continue }
  const browser = await engine.launch(engine === chromium ? { channel: name } : {})
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('https://**/*', (r) => r.abort())
    await login(page)
    await page.locator('.portal-quick').getByRole('link', { name: 'KYC Verification' }).click()
    await heading(page, 'Identity Verification')
    await page.goto(base + '/client/kyc')
    await heading(page, 'Identity Verification')
    await page.getByRole('navigation', { name: 'Portal navigation' }).getByRole('link', { name: 'Dashboard', exact: true }).click()
    await page.getByRole('link', { name: 'KYC Verification', exact: true }).last().click()
    await heading(page, 'Identity Verification')
    await page.getByRole('heading', { name: 'Not Started' }).waitFor()
    const sidebar = page.getByRole('navigation', { name: 'Portal navigation' })
    assert.equal(await sidebar.getByRole('link', { name: 'KYC Verification' }).getAttribute('aria-current'), 'page')
    if (name === 'chrome') {
      await page.mouse.move(0, 0)
      for (const width of [320, 390, 768, 1024, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: 960 }); await noOverflow(page)
        if ([390, 768, 1440].includes(width)) await page.screenshot({ path: out + '/overview-' + width + '.png', fullPage: true })
      }
      await page.setViewportSize({ width: 1440, height: 960 })
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(axe.violations.map((v) => v.id), [])
    }
    if (name === 'chrome') {
      await page.getByRole('button', { name: 'Start verification' }).focus()
      await page.keyboard.press('Enter')
    } else await click(page, 'Start verification')
    await heading(page, 'Personal Information')
    await click(page, 'Continue')
    await page.getByRole('alert').waitFor()
    await page.getByLabel('Demo profile').selectOption('fictional-john')
    await click(page, 'Continue')
    await heading(page, 'Identity Verification')
    await page.getByLabel('Identity document type').selectOption('identity_card')
    await page.getByRole('button', { name: 'Select sample-a' }).first().click()
    await page.getByRole('button', { name: 'Select sample-b' }).last().click()
    if (name === 'chrome') {
      await page.getByRole('button', { name: 'Preview' }).first().focus()
      await page.keyboard.press('Enter')
    } else await page.getByRole('button', { name: 'Preview' }).first().click()
    await page.getByRole('dialog', { name: 'Sample document preview' }).getByText('SAMPLE DOCUMENT', { exact: true }).waitFor()
    if (name === 'chrome') await page.keyboard.press('Escape')
    else await page.getByRole('button', { name: 'Close preview' }).click()
    await page.getByRole('button', { name: 'Replace sample' }).first().click()
    await page.getByRole('button', { name: 'Remove' }).first().click()
    await click(page, 'Continue'); await page.getByRole('alert').waitFor()
    await page.getByRole('button', { name: 'Select sample-a' }).first().click()
    await click(page, 'Save and exit')
    await page.getByRole('heading', { name: 'In Progress' }).waitFor()
    await page.reload()
    await click(page, 'Resume verification')
    await heading(page, 'Identity Verification')
    await click(page, 'Continue'); await heading(page, 'Proof of Address')
    await page.getByRole('button', { name: 'Select sample-a' }).click()
    await click(page, 'Continue'); await heading(page, 'Review and Submit')
    if (name === 'chrome') await page.screenshot({ path: out + '/review-desktop.png', fullPage: true })
    await page.goBack(); await heading(page, 'Proof of Address')
    await page.goForward(); await heading(page, 'Review and Submit')
    await page.getByLabel('I understand this is a simulated frontend demonstration.').check()
    await click(page, 'Submit demo request')
    await page.getByRole('heading', { name: 'Pending Review' }).waitFor()
    await page.getByRole('status').filter({ hasText: 'No real identity verification' }).waitFor()
    await page.reload()
    await page.getByRole('heading', { name: 'Pending Review' }).waitFor()
    await page.locator('summary[aria-label="Notifications, unread"]').click()
    await page.getByText('Verification · Pending Review', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Mark all as read' }).click()
    assert.equal(await page.locator('input[type=file]').count(), 0)
    await sidebar.getByRole('link', { name: 'Open Live Account' }).first().click()
    await page.getByText(/Verification is pending/).waitFor()
    await page.getByRole('link', { name: /View KYC verification/ }).click()
    await heading(page, 'Identity Verification')
    if (name === 'chrome') {
      for (const status of ['rejected', 'additional_information', 'approved', 'restricted']) {
        await page.evaluate((status) => {
          const key = 'foxnance.demo-kyc.v1.demo-client'
          const r = JSON.parse(localStorage.getItem(key))
          r.status = status
          const last = r.requests.at(-1)
          last.status = status
          last.history.push({ status, at: new Date().toISOString(), reason: 'Fictional review feedback', affectedStep: 'identity' })
          localStorage.setItem(key, JSON.stringify(r))
        }, status)
        await page.reload()
        const label = { rejected: 'Rejected', additional_information: 'Additional Information Required', approved: 'Approved', restricted: 'Restricted' }[status]
        await page.getByRole('heading', { name: label, exact: true }).waitFor()
        if (status === 'rejected' || status === 'additional_information') {
          await click(page, 'Correct and resubmit')
          await heading(page, 'Identity Verification')
          await click(page, 'Continue')
          await heading(page, 'Review and Submit')
          // Restore the isolated fixture to the pending request before the next scenario.
          await page.goto(base + '/client/kyc-verification')
        }
        if (status === 'approved') {
          await sidebar.getByRole('link', { name: 'Open Live Account' }).first().click()
          await page.getByText(/simulated request will still require provisioning/).waitFor()
          await sidebar.getByRole('link', { name: 'KYC Verification' }).click()
          await heading(page, 'Identity Verification')
        }
      }
    }
    assert.deepEqual(errors, [])
    await context.close()
    if (name === 'chrome') {
      const mobile = await browser.newContext({ viewport: { width: 320, height: 760 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
      const p = await mobile.newPage(); await login(p)
      await p.getByRole('button', { name: 'Toggle sidebar' }).tap()
      await p.getByRole('dialog', { name: 'Portal navigation' }).getByRole('link', { name: 'KYC Verification' }).tap()
      await heading(p, 'Identity Verification'); await noOverflow(p)
      await p.getByRole('button', { name: 'Start verification' }).tap()
      await p.getByLabel('Demo profile').selectOption('fictional-john')
      await p.getByRole('button', { name: 'Continue' }).tap()
      await heading(p, 'Identity Verification'); await noOverflow(p)
      await mobile.close()
    }
    console.log(name, 'KYC workflow passed')
  } finally { await browser.close() }
}
