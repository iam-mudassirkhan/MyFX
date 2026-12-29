import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { isDashboardDemoEnabled } from '../src/dashboard/demoPolicy.ts'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')

for (const deployment of ['production', 'unknown-hosted', 'unexpected']) {
  assert.equal(isDashboardDemoEnabled({ deployment, development: true, configured: 'true' }), false)
}
assert.equal(isDashboardDemoEnabled({ deployment: 'preview', development: false }), false)
assert.equal(isDashboardDemoEnabled({ deployment: 'preview', development: false, configured: 'false' }), false)
assert.equal(isDashboardDemoEnabled({ deployment: 'preview', development: false, configured: 'true' }), true)
assert.equal(isDashboardDemoEnabled({ deployment: 'local', development: true }), true)
assert.equal(isDashboardDemoEnabled({ deployment: 'local', development: false }), false)

function buildFor(deployment, directory) {
  const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', directory], {
    env: { ...process.env, VERCEL: '1', VERCEL_ENV: deployment, VITE_DASHBOARD_DEMO: 'true', VITE_LOGIN_PATH: '' },
    encoding: 'utf8', maxBuffer: 20 * 1024 * 1024,
  })
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || String(result.error))
}

async function withPreview(directory, port, run) {
  const server = await preview({ configFile: false, build: { outDir: directory }, preview: { host: '127.0.0.1', port, strictPort: true } })
  try { await run('http://127.0.0.1:' + port) }
  finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
}

async function login(page, email, password = '123456') {
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
}

buildFor('preview', '.tools/hosted-demo-preview')
buildFor('production', '.tools/hosted-demo-production')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await withPreview('.tools/hosted-demo-preview', 4198, async (base) => {
    for (const [email, path] of [
      ['client@foxnance.com', '/client/dashboard'],
      ['admin@foxnance.com', '/admin/dashboard'],
      ['superadmin@foxnance.com', '/super-admin/dashboard'],
      ['sales@foxnance.com', '/sales/dashboard'],
    ]) {
      const context = await browser.newContext()
      const page = await context.newPage()
      await page.route('https://**/*', (route) => route.abort())
      await page.goto(base + '/sign-in')
      await login(page, email, 'incorrect')
      await page.getByRole('alert').filter({ hasText: 'Unable to log in' }).waitFor()
      await login(page, email)
      await page.waitForURL(base + path)
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.locator('.portal').waitFor()
      assert.equal(new URL(page.url()).pathname, path)
      if (email === 'superadmin@foxnance.com') {
        await page.getByRole('heading', { name: 'Super Admin Dashboard' }).waitFor()
        await page.getByText('Total Clients', { exact: true }).first().waitFor()
        assert.equal(await page.getByText('This module is planned for a later phase.', { exact: false }).count(), 0)
      }
      await context.close()
    }
    console.log('Vercel preview build, four demo roles, invalid password and refresh passed')
  })
  await withPreview('.tools/hosted-demo-production', 4199, async (base) => {
    const productionBrowser = await chromium.launch({ channel: 'chrome' })
    const page = await productionBrowser.newPage()
    await page.goto(base + '/sign-in')
    await login(page, 'client@foxnance.com')
    await page.getByRole('status').filter({ hasText: 'Login is not connected yet' }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/sign-in')
    await page.goto(base + '/client/dashboard').catch((error) => {
      if (!String(error).includes('interrupted by another navigation')) throw error
    })
    await page.waitForURL(base + '/sign-in')
    await productionBrowser.close()
    console.log('Vercel production build rejects demo login even with the flag enabled')
  })
} finally { await browser.close() }
