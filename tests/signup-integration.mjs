import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { createServer } from 'vite'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.tools/browsers')
process.env.VITE_SIGNUP_START_PATH = '/api/signup/start'
process.env.VITE_SIGNUP_VERIFY_PATH = '/api/signup/verify'
process.env.VITE_SIGNUP_GOOGLE_PATH = '/api/signup/google'
const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const server = await createServer({ server: { host: '127.0.0.1', port: 4199, strictPort: true } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  const received = []
  await page.route('**/api/signup/**', async route => {
    const request = route.request()
    const endpoint = new URL(request.url()).pathname
    if (endpoint.endsWith('/google')) {
      await route.fulfill({ contentType: 'text/html', body: '<title>OAuth entry</title>' })
      return
    }
    received.push({ endpoint, data: request.postDataJSON() })
    await route.fulfill({ json: { status: endpoint.endsWith('/start') ? 'code_sent' : 'account_created' } })
  })
  await page.goto('http://127.0.0.1:4199/markets/forex')
  await page.getByRole('button', { name: 'Open Account' }).click()
  await page.getByRole('dialog', { name: 'Log in' }).getByRole('button', { name: 'Sign up' }).click()
  const dialog = page.getByRole('dialog', { name: 'Create your account' })
  await dialog.getByLabel('Full name').fill('Test User')
  await dialog.getByLabel('Date of birth').fill('1995-05-20')
  await dialog.getByLabel('Email address').fill('test@example.com')
  await dialog.getByLabel('Phone country code').selectOption('PK')
  await dialog.getByLabel('Phone number').fill('03001234567')
  await dialog.getByLabel('Country of birth').selectOption('PK')
  await dialog.getByLabel('Country of residence').selectOption('PK')
  await dialog.getByRole('button', { name: 'Continue to email verification' }).click()
  await dialog.getByRole('heading', { name: 'Verify your email' }).waitFor()
  assert.deepEqual(received[0], {
    endpoint: '/api/signup/start',
    data: { fullName: 'Test User', phone: '+923001234567', countryOfBirth: 'PK', countryOfResidence: 'PK', email: 'test@example.com', dateOfBirth: '1995-05-20' },
  })
  await dialog.getByLabel('Verification code').fill('123456')
  await dialog.getByRole('button', { name: 'Verify email' }).click()
  await dialog.getByRole('heading', { name: 'Account created' }).waitFor()
  assert.deepEqual(received[1], { endpoint: '/api/signup/verify', data: { code: '123456' } })
  await dialog.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Open Account' }).click()
  await page.getByRole('dialog', { name: 'Log in' }).getByRole('button', { name: 'Sign up' }).click()
  await dialog.getByRole('button', { name: 'Sign up with Google' }).click()
  await page.waitForURL('**/api/signup/google')
  console.log('Configured signup integration contract passed with mocked server responses')
} finally {
  await browser?.close()
  await server.close()
}
