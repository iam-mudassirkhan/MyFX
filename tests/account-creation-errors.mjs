import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const base = process.argv[2] ?? 'http://127.0.0.1:5186'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  async function fixture(mode) {
    const page = await browser.newPage()
    await page.route(/\/src\/dashboard\/mockAccountCreation\.ts(?:\?|$)/, async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      const override = mode === 'restricted'
        ? 'mockAccountCreation.eligibility = async () => "restricted";'
        : 'const oldOptions = mockAccountCreation.options; let optionsFailures = 2; mockAccountCreation.options = async (...args) => { if (optionsFailures-- > 0) throw Error("fixture"); return oldOptions(...args); }; const oldSubmit = mockAccountCreation.submit; let attempts = 0; mockAccountCreation.submit = async (...args) => { attempts++; window.__attempts = attempts; await new Promise(resolve => setTimeout(resolve, 350)); if (attempts === 1) throw Error("fixture"); return oldSubmit(...args); };'
      await route.fulfill({ response, body: body + '\n' + override })
    })
    await page.goto(base + '/sign-in')
    await page.getByLabel('Email address').fill('client@foxnance.com')
    await page.getByLabel('Password', { exact: true }).fill('123456')
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    await page.waitForURL('**/client/dashboard')
    await page.goto(base + '/client/trading-accounts/open-live')
    return page
  }
  const failure = await fixture('failure')
  await failure.getByRole('button', { name: 'Try again' }).click()
  await failure.getByRole('radio', { name: 'Fox Edge' }).check()
  await failure.getByRole('button', { name: 'Review request' }).click()
  await failure.getByRole('button', { name: 'Confirm request' }).click()
  await failure.getByRole('alert').filter({ hasText: 'Your selections are saved' }).waitFor()
  await failure.getByRole('button', { name: 'Back', exact: true }).click()
  assert.equal(await failure.getByRole('radio', { name: 'Fox Edge' }).isChecked(), true)
  await failure.getByRole('button', { name: 'Review request' }).click()
  await failure.getByRole('button', { name: 'Confirm request' }).evaluate((button) => { button.click(); button.click() })
  await failure.getByRole('heading', { name: 'Simulated live request submitted' }).waitFor()
  assert.equal(await failure.evaluate(() => window.__attempts), 2)
  await failure.close()
  const restricted = await fixture('restricted')
  await restricted.getByText('Live account requests are unavailable for this profile.').waitFor()
  assert.equal(await restricted.getByRole('button', { name: 'Review request' }).isDisabled(), true)
  await restricted.close()
  console.log('Development fixtures: load retry, submit error, retained selection, duplicate protection and restricted state passed')
} finally { await browser.close() }
