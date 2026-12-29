import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return next(specifier + '.ts', context)
    throw error
  }
} })
const { MockVerificationRepository, createVerificationService, applyVerificationDecision } = await import('../src/dashboard/mockVerification.ts')
const { defaultVerificationDraft, validateVerification, canTransition, eligibilityForStatus } = await import('../src/dashboard/kycConfig.ts')
const { MockAccountRepository } = await import('../src/dashboard/mockAccountRepository.ts')
const { createMockAccountCreation } = await import('../src/dashboard/mockAccountCreation.ts')
const storage = new Map([['foxnance.demo-accounts.v1.demo-client', '[]']])
const port = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
const repo = new MockVerificationRepository(() => port)
const service = createVerificationService(repo, (id) => ['demo-client', 'other'].includes(id))
const signal = new AbortController().signal
const key = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const draft = { ...defaultVerificationDraft(), profileId: 'fictional-john',
  identitySamples: [{ category: 'passport', side: 'single', sampleId: 'sample-a' }],
  addressSample: { category: 'utility_bill', side: 'single', sampleId: 'sample-b' }, step: 'review' }
assert.equal((await service.current('demo-client', signal)).status, 'not_started')
assert.ok(validateVerification(defaultVerificationDraft(), 'review').length)
assert.deepEqual(validateVerification(draft, 'review'), [])
assert.ok(validateVerification({ ...draft, identity: 'identity_card' }, 'identity').length)
await assert.rejects(service.current('stranger', signal))
await assert.rejects(service.submit('demo-client', draft, key(1), signal))
await service.saveDraft('demo-client', draft, signal)
assert.equal(new MockVerificationRepository(() => port).read('demo-client').draft.profileId, 'fictional-john')
const savedDraft = JSON.stringify(repo.read('demo-client'))
let failWrite = true
let published = 0
const recoverable = new MockVerificationRepository(() => ({
  ...port,
  setItem(name, value) {
    if (failWrite) throw new Error('Synthetic write fault')
    port.setItem(name, value)
  },
}), () => published++)
await assert.rejects(recoverable.submit('demo-client', draft, key(1)), /storage could not save/i)
assert.equal(JSON.stringify(repo.read('demo-client')), savedDraft)
assert.equal(published, 0)
failWrite = false
const [request, duplicate] = await Promise.all([
  recoverable.submit('demo-client', draft, key(1)), service.submit('demo-client', draft, key(1), signal),
])
assert.equal(published, 1)
assert.equal(request.id, duplicate.id)
assert.equal((await service.current('demo-client', signal)).requests.length, 1)
assert.equal((await service.eligibility('demo-client', signal)).state, 'verification_pending')
assert.equal((await service.current('other', signal)).status, 'not_started')
await assert.rejects(service.saveDraft('demo-client', draft, signal))
await assert.rejects(service.submit('demo-client', draft, key(2), signal))
const pending = repo.read('demo-client')
const authority = { reviewerId: 'reviewer-1', permissions: ['kyc:review'] }
const decision = { outcome: 'approved', reviewerId: 'reviewer-1', reason: 'Fictional review', affectedStep: 'identity' }
const at = '2026-01-01T00:00:00Z'
assert.throws(() => applyVerificationDecision(pending, decision, { ...authority, permissions: [] }, at))
assert.throws(() => applyVerificationDecision(pending, { ...decision, reviewerId: 'demo-client' }, { reviewerId: 'demo-client', permissions: ['kyc:review'] }, at))
const approved = applyVerificationDecision(pending, decision, authority, at)
assert.equal(eligibilityForStatus(approved.status), 'eligible')
assert.throws(() => applyVerificationDecision(approved, decision, authority, at))
assert.equal(canTransition('not_started', 'approved'), false)
for (const outcome of ['rejected', 'additional_information']) {
  const reviewed = applyVerificationDecision(pending, { ...decision, outcome }, authority, at)
  storage.set('foxnance.demo-kyc.v1.demo-client', JSON.stringify(reviewed))
  await service.saveDraft('demo-client', draft, signal)
  const next = await service.submit('demo-client', draft, key(outcome === 'rejected' ? 3 : 4), signal)
  assert.equal(next.status, 'pending_review')
  assert.equal(repo.read('demo-client').requests.length, 2)
  storage.set('foxnance.demo-kyc.v1.demo-client', JSON.stringify(pending))
}
storage.set('foxnance.demo-kyc.v1.demo-client', JSON.stringify(approved))
const accounts = new MockAccountRepository(() => port)
const creation = createMockAccountCreation(accounts, (id) => id === 'demo-client', () => eligibilityForStatus(repo.read('demo-client').status))
assert.equal(await creation.eligibility('demo-client', signal), 'eligible')
const live = await creation.submit('demo-client', { kind: 'live', typeId: 'fox-start', platform: 'MT5', currency: 'USD', leverage: '1:500', virtualBalanceMinor: null }, key(5), signal)
assert.equal(accounts.accounts('demo-client')[0].status, 'pending')
assert.equal(accounts.accounts('demo-client')[0].balance.minor, 0)
assert.ok(live.accountId)
assert.equal(JSON.parse(storage.get('foxnance.demo-accounts.v1.demo-client'))[0].status, 'pending')
assert.equal(typeof service.decide, 'undefined')
assert.throws(() => repo.save('demo-client', { ...draft, profileId: 'real-person' }))
console.log('KYC lifecycle, ownership, persistence, review permissions, resubmission and account eligibility passed')
