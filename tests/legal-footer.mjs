import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const requireTool = createRequire(new URL('../.tools/package.json', import.meta.url))
const { chromium } = requireTool('playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 4199, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome' })
const base = 'http://127.0.0.1:4199'
const policies = ['terms-and-conditions', 'privacy-policy', 'risk-disclosure', 'kyc-aml-policy',
  'deposit-withdrawal-policy', 'client-agreement', 'restricted-jurisdictions', 'cookie-policy']

try {
  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    await page.route('https://**/*', (route) => route.abort())
    await page.goto(base + '/company/legal-documents')
    assert.equal(await page.locator('main #legal-disclosures').count(), 0)
    const disclosures = page.locator('.fx-legal-disclosures p')
    await disclosures.first().waitFor()
    const legalCopy = await disclosures.allTextContents()
    assert.equal(legalCopy.length, 6)
    assert.match(legalCopy[3], /MaziMatic Financial Services Limited is registered under Saint Lucia Registry of International Business Companies with registration number 2021-03041\./)
    assert.match(legalCopy[5], /Afghanistan, Angola, Bahamas/)
    for (const slug of policies) {
      const path = '/company/legal-documents/' + slug
      await page.locator(`main a[href="${path}"]`).click()
      await page.waitForURL(base + path)
      const policyContent = slug === 'privacy-policy'
        ? page.getByRole('heading', { name: '1. Collection and Use of Personal Information' })
        : slug === 'terms-and-conditions'
          ? page.locator('.terms-policy-copy')
        : slug === 'kyc-aml-policy'
          ? page.locator('.kyc-policy-copy')
        : slug === 'risk-disclosure'
          ? page.locator('.risk-disclosure-copy')
        : slug === 'restricted-jurisdictions'
          ? page.locator('.risk-disclosure-copy')
        : slug === 'cookie-policy'
          ? page.locator('.cookie-policy-copy')
        : page.getByText('Draft for review.', { exact: false })
      await policyContent.waitFor()
      await page.reload()
      await policyContent.waitFor()
      if (slug === 'privacy-policy') {
        assert.equal(await page.locator('.privacy-policy-copy section').count(), 9)
        assert.equal(await page.locator('.privacy-policy-copy li').count(), 32)
        await page.getByText('support@foxnance.com', { exact: false }).waitFor()
      }
      if (slug === 'terms-and-conditions') {
        assert.equal(await page.locator('article.fx-card').count(), 0)
        await page.getByRole('heading', { name: 'Trading Volume Requirement for Withdrawals' }).waitFor()
        assert.equal(await page.locator('.terms-policy-copy table tbody tr').count(), 2)
        await page.getByRole('heading', { name: 'Toxic Trading Percentage Calculation' }).waitFor()
        await page.getByText('support@foxnance.com', { exact: false }).first().waitFor()
      }
      if (slug === 'kyc-aml-policy') {
        assert.equal(await page.locator('.kyc-policy-copy li').count(), 43)
        assert.equal(await page.locator('.kyc-policy-copy .country-list-card').count(), 2)
        assert.equal(await page.locator('article.fx-card').count(), 0)
        await page.getByText('For more information you can contact us at support@Foxnance.com').waitFor()
      }
      if (slug === 'risk-disclosure') {
        assert.equal(await page.locator('.risk-disclosure-copy .country-list-card').count(), 2)
        assert.equal(await page.locator('.risk-disclosure-copy li').count(), 29)
        assert.equal(await page.locator('article.fx-card').count(), 0)
        await page.getByRole('heading', { name: 'Restricted Region', exact: true }).waitFor()
      }
      if (slug === 'restricted-jurisdictions') {
        assert.equal(await page.locator('.risk-disclosure-copy .country-list-card').count(), 2)
        assert.equal(await page.locator('.risk-disclosure-copy li').count(), 29)
        assert.equal(await page.locator('article.fx-card').count(), 0)
        await page.getByRole('heading', { name: 'Restricted Region', exact: true }).waitFor()
      }
      if (slug === 'cookie-policy') {
        assert.equal(await page.locator('article.fx-card').count(), 0)
        await page.getByRole('heading', { name: 'Third-party market widgets' }).waitFor()
        await page.locator('.cookie-policy-copy').getByRole('link', { name: 'Privacy Policy', exact: true }).waitFor()
        await page.locator('.cookie-policy-copy .agreement-contents summary').click()
        await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Managing your choices' }).click()
        assert.equal(await page.evaluate(() => location.hash), '#managing-your-choices')
      }
      if (slug === 'deposit-withdrawal-policy' || slug === 'client-agreement') {
        assert.equal(await page.locator('article.fx-card').count(), 0)
        await page.locator('.policy-draft-copy').waitFor()
        await page.getByRole('navigation', { name: 'Related policies' }).waitFor()
        await page.locator('.agreement-contents summary').click()
        const contents = page.getByRole('navigation', { name: 'On this page' })
        await contents.getByRole('link').first().click()
        assert(await page.evaluate(() => location.hash.length > 1))
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.getByRole('link', { name: 'All legal documents' }).click()
      await page.waitForURL(base + '/company/legal-documents')
    }
    const footer = page.getByRole('navigation', { name: 'Legal policies' })
    await footer.getByRole('link', { name: 'Privacy Policy' }).click()
    await page.waitForURL(base + '/company/legal-documents/privacy-policy')
    await page.close()
  }
  console.log('Legal policy routes and footer passed at mobile, tablet and desktop widths.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
