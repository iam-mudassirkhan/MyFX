import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return next(specifier + '.ts', context)
    throw error
  }
} })
const { MockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockWithdrawals, createMockWithdrawalOperations } = await import('../src/dashboard/mockWithdrawals.ts')
const { maximumWithdrawal, reservationFor, withdrawalOptions } = await import('../src/dashboard/withdrawalConfig.ts')
const { createMockDeposits } = await import('../src/dashboard/mockDeposits.ts')
const { depositOptions } = await import('../src/dashboard/depositConfig.ts')
const owner = 'fixture-client'
const signal = new AbortController().signal
const storeKey = 'foxnance.demo-financial.v1.' + owner
const memory = new Map([[storeKey, JSON.stringify({ version: 1, ownerId: owner, deposits: [], movements: [] })]])
const storage = () => ({ getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) })
const usd = (minor) => ({ currency: 'USD', minor })
const key = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const account = { id: 'live-start', reference: 'MT5-784564', kind: 'live', status: 'active', name: 'Fox Start',
  platform: 'MT5', balance: usd(350000), equity: usd(380000), usedMargin: usd(0), leverage: '1:500' }
const accounts = [account, { ...account, id: 'restricted', status: 'restricted' }, { ...account, id: 'pending', status: 'pending' },
  { ...account, id: 'demo', kind: 'demo' }, { ...account, id: 'margin', usedMargin: usd(1000) },
  { ...account, id: 'empty', balance: usd(0) }, { ...account, id: 'loss', equity: usd(250000) },
  { ...account, id: 'open-position' }, { ...account, id: 'unknown-positions' }]
const depositConfig = { ...depositOptions, methods: depositOptions.methods.map((method) => ({
  ...method, fees: { providerMinor: 0, brokerageMinor: 0 },
})) }
const repository = new MockFinancialRepository(storage, () => {}, depositConfig)
const authorized = (id) => id === owner
let kyc = { state: 'eligible', verificationStatus: 'approved' }
const base = () => accounts
const positions = (item) => item.id === 'open-position' ? 'open' : item.id === 'unknown-positions' ? 'unknown' : 'clear'
const service = createMockWithdrawals(repository, authorized, base, () => kyc, positions)
const { review, payouts } = createMockWithdrawalOperations(repository)
const reviewer = { id: 'reviewer', permissions: ['finance:review-withdrawal'] }
const executor = { id: 'executor', permissions: ['finance:execute-payout'] }
const draft = { accountId: account.id, methodId: 'bank', destinationId: 'sample-bank-1', amount: '1000' }
const funds = async () => (await service.accounts(owner, signal))[0].funds
const balance = () => repository.applyBalances(owner, accounts)[0].balance.minor

const deposit = createMockDeposits(repository, authorized, async () => accounts, { eligibility: async () => kyc }, depositConfig)
const legacyDeposit = await deposit.submit(owner, { accountId: account.id, methodId: 'bank', amount: '1' }, key(100), signal)
const legacyRecord = JSON.parse(memory.get(storeKey))
delete legacyRecord.withdrawals
memory.set(storeKey, JSON.stringify(legacyRecord))
assert.deepEqual(repository.read(owner).withdrawals, [])
assert.equal((await deposit.detail(owner, legacyDeposit.id, signal)).id, legacyDeposit.id)
assert.deepEqual((await service.accounts(owner, signal)).map(({ state }) => state),
  ['eligible', 'restricted', 'provisioning', 'demo', 'margin_restricted', 'insufficient_funds', 'eligible', 'margin_restricted', 'margin_restricted'])
assert.equal((await funds()).available.minor, 350000)
assert.equal((await service.accounts(owner, signal)).find((item) => item.account.id === 'loss').funds.available.minor, 250000)
for (const state of ['verification_required', 'verification_pending', 'restricted']) {
  kyc = { state }
  assert.equal((await service.accounts(owner, signal))[0].state, state)
  await assert.rejects(service.submit(owner, draft, key(1), signal))
}
kyc = { state: 'eligible', verificationStatus: 'approved' }
for (const accountId of ['foreign', 'restricted', 'pending', 'demo', 'margin', 'empty', 'open-position', 'unknown-positions'])
  await assert.rejects(service.submit(owner, { ...draft, accountId }, key(1), signal))
await assert.rejects(service.submit('another-owner', draft, key(1), signal))
await assert.rejects(service.submit(owner, { ...draft, destinationId: 'sample-wallet-1' }, key(1), signal))
await assert.rejects(service.submit(owner, { ...draft, methodId: 'wallet', destinationId: 'sample-wallet-1' }, key(1), signal), /not configured/)
for (const amount of ['0', '-1', '1.234', '1e2', '0.01', '10001', '9007199254740992'])
  await assert.rejects(service.submit(owner, { ...draft, amount }, key(1), signal))
const selected = (await service.accounts(owner, signal))[0]
const feeMethod = { ...withdrawalOptions.methods[0], fees: { providerMinor: 500, brokerageMinor: 200, treatment: 'on_top' } }
const fees = { ...withdrawalOptions, methods: [feeMethod] }
const quote = service.quote(draft, selected, fees)
assert.equal(quote.debit.minor, 100700)
assert.equal(quote.payout.minor, 100000)
assert.equal(maximumWithdrawal(350000, feeMethod, fees), 349300)
assert.equal(maximumWithdrawal(350000, { ...feeMethod, maximum: 2000 }, fees), 2000)
assert.equal(service.quote(draft, selected, { ...fees, methods: [{ ...feeMethod, fees: { ...feeMethod.fees, treatment: 'from_payout' } }] }).payout.minor, 99300)
assert.throws(() => service.quote(draft, selected, { ...fees, methods: [{ ...feeMethod, currencies: [] }] }), /currency/)

const [request, replay, concurrent] = await Promise.all([
  service.submit(owner, draft, key(1), signal), service.submit(owner, draft, key(1), signal),
  service.submit(owner, draft, key(2), signal),
])
assert.equal(request.id, replay.id)
assert.notEqual(request.id, concurrent.id)
assert.equal((await funds()).reserved.minor, 200000)
assert.equal((await funds()).available.minor, 150000)
assert.equal(balance(), 350000)
await assert.rejects(service.submit(owner, { ...draft, amount: '1001' }, key(1), signal), /Reference already used/)
assert.deepEqual((await Promise.allSettled([
  service.submit(owner, draft, key(3), signal), service.submit(owner, draft, key(4), signal),
])).map(({ status }) => status), ['fulfilled', 'rejected'])
assert.equal((await funds()).reserved.minor, 300000)
assert.equal((await funds()).available.minor, 50000)

await assert.rejects(review.decide({ ...reviewer, id: owner }, owner, request.id, { status: 'approved' }))
await assert.rejects(review.decide(executor, owner, request.id, { status: 'approved' }))
await assert.rejects(payouts.record(executor, owner, request.id, { status: 'completed', attemptId: 'test-payout' }))
assert.equal((await review.queue(reviewer, owner)).length, 3)
await review.decide(reviewer, owner, request.id, { status: 'approved' })
assert.equal(balance(), 350000)
await assert.rejects(service.cancel(owner, request.id, signal))
await payouts.record(executor, owner, request.id, { status: 'processing', attemptId: 'test-payout' })
await assert.rejects(payouts.record(executor, owner, request.id, { status: 'failed', attemptId: 'test-payout' }), /uncertain/)
await payouts.record(executor, owner, request.id, { status: 'reconciliation_required', attemptId: 'test-payout' })
assert.equal((await funds()).reserved.minor, 300000)
await assert.rejects(payouts.record(executor, owner, request.id, { status: 'processing', attemptId: 'another-attempt' }))
await Promise.all([
  payouts.record(executor, owner, request.id, { status: 'completed', attemptId: 'test-payout' }),
  payouts.record(executor, owner, request.id, { status: 'completed', attemptId: 'test-payout' }),
  repository.transition(owner, { reviewerId: 'fixture-admin', transactionId: legacyDeposit.id, status: 'completed' }, ['finance:simulate']),
])
assert.equal(repository.read(owner).movements.filter((m) => m.transactionId === request.id).length, 1)
assert.equal(balance(), 250100)
assert.equal(repository.applyBalances(owner, accounts)[0].equity.minor, 280100)
assert.equal((await funds()).available.minor, 50100)
assert.equal((await funds()).floatingProfit.minor, 30000)

await service.cancel(owner, concurrent.id, signal)
await service.cancel(owner, concurrent.id, signal)
const third = await service.detail(owner, 'wd-' + key(3), signal)
await review.decide(reviewer, owner, third.id, { status: 'information_required', reason: 'Sample follow-up' })
await review.decide(reviewer, owner, third.id, { status: 'pending_review' })
await review.decide(reviewer, owner, third.id, { status: 'rejected', reason: 'Sample rejection' })
await review.decide(reviewer, owner, third.id, { status: 'rejected' })
assert.equal((await funds()).reserved.minor, 0)
assert.equal(balance(), 250100)

const failed = await service.submit(owner, draft, key(5), signal)
await review.decide(reviewer, owner, failed.id, { status: 'approved' })
await payouts.record(executor, owner, failed.id, { status: 'processing', attemptId: 'failed-payout' })
await payouts.record(executor, owner, failed.id, { status: 'failed', confirmedUnpaid: true, attemptId: 'failed-payout' })
assert.equal((await funds()).reserved.minor, 0)
assert.equal(balance(), 250100)
const persisted = await service.submit(owner, draft, key(6), signal)
const reloaded = new MockFinancialRepository(storage, () => {}, depositConfig)
const refreshed = createMockWithdrawals(reloaded, authorized, base, () => kyc, positions)
const record = reloaded.read(owner)
assert.equal(record.deposits[0].status, 'completed')
assert.equal(record.movements.length, 2)
assert.deepEqual(record.withdrawals.map((item) => reservationFor(item).state), ['consumed', 'released', 'released', 'released', 'held'])
assert.equal((await refreshed.accounts(owner, signal))[0].funds.reserved.minor, 100000)
assert.equal((await refreshed.detail(owner, persisted.id, signal)).status, 'pending_review')
assert.deepEqual(reloaded.read('another-owner').withdrawals, [])
assert.equal(reloaded.applyBalances(owner, accounts).find((item) => item.id === 'demo').balance.minor, 350000)
console.log('Withdrawal service passed: eligibility, fees, migration, over-reservation, idempotency, settlement, release, reconciliation and deposit coexistence')
