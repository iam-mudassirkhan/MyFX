import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({ resolve(s, c, next) {
  try { return next(s, c) } catch (e) {
    if (s.startsWith('.') && !s.endsWith('.ts')) return next(s + '.ts', c)
    throw e
  }
} })
const { createPromotionService, availability, eligibility, transitionBenefit, transitionParticipation } =
  await import('../src/dashboard/promotions/service.ts')
const { campaigns } = await import('../src/dashboard/promotions/config.ts')
const signal = new AbortController().signal
const time = new Date('2026-12-25T12:00:00Z')
const context = { kyc: 'required', activeLive: true, partner: true, currency: 'USD' }
assert.equal(availability(campaigns[0], time), 'active')
assert.equal(availability(campaigns[3], time), 'scheduled')
assert.equal(availability(campaigns[4], time), 'expired')
assert.equal(availability(campaigns[5], time), 'paused')
assert.equal(availability({ ...campaigns[0], end: 'invalid' }, time), 'cancelled')
assert.equal(eligibility(campaigns[1], 'active', context, null).state, 'not_eligible')
assert.equal(eligibility(campaigns[1], 'active', { ...context, kyc: 'pending' }, null).state, 'pending')
assert.equal(eligibility(campaigns[1], 'active', { ...context, kyc: 'approved', activeLive: false }, null).state, 'not_eligible')
assert.equal(eligibility(campaigns[1], 'active', { ...context, kyc: 'approved' }, null).state, 'eligible')
assert.equal(eligibility(campaigns[2], 'active', { ...context, partner: false }, null).state, 'not_eligible')
assert.equal(eligibility(campaigns[0], 'active', context, null).state, 'eligible')
const values = new Map()
const store = { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
let current = { ...context }, events = 0, fail = false
const deps = { authorize: owner => ['client-a', 'client-b'].includes(owner), context: async () => current,
  storage: () => ({ ...store, setItem: (k, v) => { if (fail) throw Error('disk'); store.setItem(k, v) } }),
  notify: () => events++, clock: () => time }
const service = createPromotionService(deps)
assert.deepEqual(await service.activity('client-a', signal), [])
let snap = await service.snapshot('client-a', signal)
assert.ok(snap.campaigns.every(c => !['draft','cancelled'].includes(c.availability)))
assert.equal(snap.campaigns.find(c => c.campaign.featured).campaign.id, 'welcome')
assert.equal(await service.details('client-a', 'draft', signal), null)
assert.equal(await service.details('client-a', 'unknown', signal), null)
await assert.rejects(service.snapshot('intruder', signal))
const req = { campaignId: 'welcome', termsVersion: 'demo-v1', accepted: true, requestId: '12345678-1234-1234-1234-123456789012' }
await assert.rejects(service.participate('client-a', { ...req, accepted: false }, signal))
await assert.rejects(service.participate('client-a', { ...req, termsVersion: 'outdated' }, signal))
await assert.rejects(service.participate('client-a', { ...req, campaignId: 'archive' }, signal))
await assert.rejects(service.participate('client-a', { ...req, campaignId: 'loyalty' }, signal))
current = { ...context, kyc: 'approved' }
assert.equal((await service.details('client-a', 'loyalty', signal)).eligibility.state, 'eligible')
current = { ...context, kyc: 'pending' }
await assert.rejects(service.participate('client-a', { ...req, campaignId: 'loyalty' }, signal))
fail = true
await assert.rejects(service.participate('client-a', req, signal))
assert.equal(events, 0)
fail = false
const [p, again] = await Promise.all([service.participate('client-a', req, signal), service.participate('client-a', req, signal)])
assert.deepEqual(p, again)
assert.equal(p.status, 'pending_review')
assert.equal(events, 1)
await assert.rejects(service.participate('client-a', { ...req, requestId: 'different-request' }, signal))
await assert.rejects(service.participate('client-a', { ...req, campaignId: 'partner' }, signal))
assert.equal(await service.participation('client-b', p.id, signal), null)
assert.equal((await service.activity('client-a', signal)).filter(n => n.href.endsWith(p.id)).length, 1)
const reloaded = createPromotionService(deps)
snap = await reloaded.snapshot('client-a', signal)
assert.equal(snap.campaigns.find(c => c.campaign.id === 'welcome').eligibility.state, 'participating')
assert.equal(snap.benefits.find(b => b.id === p.benefitId).status, 'pending')
const b = snap.benefits.find(b => b.id === p.benefitId)
assert.throws(() => transitionBenefit(b, 'awarded', time.toISOString(), true))
assert.throws(() => transitionBenefit(b, 'approved', time.toISOString(), false))
const approved = transitionBenefit(b, 'approved', time.toISOString(), true)
const awarded = transitionBenefit(approved, 'awarded', time.toISOString(), true)
assert.equal(transitionBenefit(awarded, 'revoked', time.toISOString(), true).status, 'revoked')
assert.throws(() => transitionParticipation(p, 'completed', time.toISOString(), true))
assert.throws(() => transitionParticipation(p, 'accepted', time.toISOString(), false))
assert.equal(transitionParticipation(p, 'accepted', time.toISOString(), true).status, 'accepted')
const empty = createPromotionService({ ...deps, campaigns: [] })
assert.equal((await empty.snapshot('client-b', signal)).campaigns.length, 0)
const key = 'foxnance.demo-promotions.v1.client-a'
const raw = values.get(key)
values.set(key, raw.replace('"owner":"client-a"', '"owner":"client-b"'))
await assert.rejects(reloaded.snapshot('client-a', signal))
values.set(key, raw)
const aborted = new AbortController(); aborted.abort()
await assert.rejects(service.snapshot('client-a', aborted.signal))
console.log('Promotion lifecycle, eligibility, idempotency, persistence and ownership checks passed.')

installDemoBrowserStorage()
const { demoServices } = await import('../src/dashboard/demoServices.ts')
const { mockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { mockVerificationRepository } = await import('../src/dashboard/mockVerification.ts')
async function financialSnapshot() {
  return JSON.stringify({
    accounts: await demoServices.accounts.list('demo-client', signal),
    live: await demoServices.accounts.summary('demo-client', 'live', signal),
    demo: await demoServices.accounts.summary('demo-client', 'demo', signal),
    dashboard: await demoServices.dashboard.summary('demo-client', signal),
    financial: mockFinancialRepository.read('demo-client'),
    verification: mockVerificationRepository.read('demo-client'),
    history: await demoServices.history.list('demo-client', {}, signal),
    partner: await demoServices.partner.read('demo-client', signal),
  })
}
const before = await financialSnapshot()
const submitted = await demoServices.promotions.participate('demo-client', req, signal)
assert.equal(submitted.status, 'pending_review')
assert.equal(await financialSnapshot(), before)
const notices = await demoServices.dashboard.notifications('demo-client', signal)
assert.equal(notices.items.filter(n => n.href?.endsWith('/' + submitted.id)).length, 1)
assert.equal(await financialSnapshot(), before)
console.log('Shared financial, KYC, partner and notification isolation checks passed.')
