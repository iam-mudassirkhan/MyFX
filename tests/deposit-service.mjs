import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return next(specifier + '.ts', context)
    throw error
  }
} })
const { MockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockDeposits } = await import('../src/dashboard/mockDeposits.ts')
const { depositOptions, depositQuote, parseAmount, safeAdd } = await import('../src/dashboard/depositConfig.ts')
const signal = new AbortController().signal
const key = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const storage = new Map([['foxnance.demo-accounts.v1.demo-client', 'unchanged'], ['foxnance.demo-kyc.v1.demo-client', 'unchanged']])
const port = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) }
const usd = (minor) => ({ minor, currency: 'USD' })
const account = { id: 'live-1', reference: 'SIM-1', name: 'Fox Start', kind: 'live', platform: 'MT5',
  balance: usd(10000), equity: usd(10500), usedMargin: usd(1000), leverage: '1:500', status: 'active' }
const accounts = [account, { ...account, id: 'pending', status: 'pending' }, { ...account, id: 'restricted', status: 'restricted' },
  { ...account, id: 'demo', kind: 'demo' }]
// Explicitly provisional fees for the isolated successful-credit fixture only.
const options = { ...depositOptions, methods: depositOptions.methods.map((m) => m.id === 'bank'
  ? { ...m, fees: { providerMinor: 25, brokerageMinor: 10 } } : m) }
const repo = new MockFinancialRepository(() => port, () => {}, options)
let kyc = 'eligible'
const service = createMockDeposits(repo, (id) => id === 'demo-client', async () => accounts,
  { eligibility: async () => ({ state: kyc, verificationStatus: 'approved' }) }, options)
const draft = { accountId: 'live-1', methodId: 'bank', amount: '100.25' }
assert.equal(parseAmount('0.01'), 1)
assert.equal(parseAmount('100.25'), 10025)
for (const bad of ['', '-1', '0', '1.234', '1e3', '1,000', '9007199254740992', ' 1']) assert.throws(() => parseAmount(bad))
assert.throws(() => safeAdd(Number.MAX_SAFE_INTEGER, 1))
assert.throws(() => depositQuote({ ...draft, amount: '0.01' }, options))
assert.throws(() => depositQuote({ ...draft, amount: '1000001' }, options))
assert.throws(() => depositQuote(draft, { ...options, methods: options.methods.map((m) => ({ ...m, currencies: [] })) }))
assert.equal(depositQuote(draft, options).payable.minor, 10060)
assert.equal(depositQuote(draft, depositOptions).credited, null)
await assert.rejects(service.accounts('foreign', signal))
assert.deepEqual((await service.accounts('demo-client', signal)).map((a) => a.state), ['eligible', 'provisioning', 'restricted', 'demo'])
for (const state of ['verification_required', 'verification_pending', 'restricted']) {
  kyc = state
  await assert.rejects(service.submit('demo-client', draft, key(1), signal))
}
kyc = 'eligible'
for (const id of ['pending', 'restricted', 'demo', 'foreign']) await assert.rejects(service.submit('demo-client', { ...draft, accountId: id }, key(1), signal))
const [first, duplicate] = await Promise.all([service.submit('demo-client', draft, key(1), signal), service.submit('demo-client', draft, key(1), signal)])
assert.equal(first.id, duplicate.id)
assert.equal(repo.read('demo-client').deposits.length, 1)
assert.equal(repo.applyBalances('demo-client', accounts)[0].balance.minor, 10000)
await assert.rejects(service.submit('demo-client', { ...draft, amount: '200' }, key(1), signal))
await assert.rejects(service.detail('foreign', first.id, signal))
assert.throws(() => repo.transition('demo-client', { reviewerId: 'demo-client', transactionId: first.id, status: 'completed' }, ['finance:simulate']))
const review = (id, status) => ({ reviewerId: 'fixture-reviewer', transactionId: id, status })
await repo.transition('demo-client', review(first.id, 'processing'), ['finance:simulate'])
await Promise.all([repo.transition('demo-client', review(first.id, 'completed'), ['finance:simulate']),
  repo.transition('demo-client', review(first.id, 'completed'), ['finance:simulate'])])
assert.equal(repo.read('demo-client').movements.length, 1)
const updated = repo.applyBalances('demo-client', accounts)
assert.equal(updated[0].balance.minor, 20025)
assert.equal(updated[0].equity.minor, 20525)
assert.equal(updated[0].usedMargin.minor, 1000)
assert.equal(updated[1].balance.minor, 10000)
assert.equal(new MockFinancialRepository(() => port, () => {}, options).applyBalances('demo-client', accounts)[0].balance.minor, 20025)
await assert.rejects(repo.transition('demo-client', review(first.id, 'failed'), ['finance:simulate']))
const failed = await service.submit('demo-client', draft, key(2), signal)
await repo.transition('demo-client', review(failed.id, 'failed'), ['finance:simulate'])
for (const [i, status] of ['rejected', 'cancelled', 'expired'].entries()) {
  const request = await service.submit('demo-client', draft, key(i + 3), signal)
  await repo.transition('demo-client', review(request.id, status), ['finance:simulate'])
  await assert.rejects(repo.transition('demo-client', review(request.id, 'completed'), ['finance:simulate']))
}
const unknownFees = new MockFinancialRepository(() => port)
const unquoted = await unknownFees.submit('demo-client', draft, key(7))
await assert.rejects(unknownFees.transition('demo-client', review(unquoted.id, 'completed'), ['finance:simulate']))
assert.equal(repo.applyBalances('demo-client', accounts)[0].balance.minor, 20025)
assert.equal(storage.get('foxnance.demo-accounts.v1.demo-client'), 'unchanged')
assert.equal(storage.get('foxnance.demo-kyc.v1.demo-client'), 'unchanged')
assert.equal(repo.read('other').deposits.length, 0)
console.log('Deposit validation, eligibility, ownership, persistence, status transitions and exactly-once credit passed')
