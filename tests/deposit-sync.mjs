import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return next(specifier + '.ts', context)
    throw error
  }
} })
const data = new Map()
const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
globalThis.window = Object.assign(new EventTarget(), { localStorage: storage, navigator: {} })
const { demoServices } = await import('../src/dashboard/demoServices.ts')
const { MockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockDeposits } = await import('../src/dashboard/mockDeposits.ts')
const { depositOptions } = await import('../src/dashboard/depositConfig.ts')
const signal = new AbortController().signal
const owner = 'demo-client'
// Only this isolated fixture supplies fees and approved eligibility.
const options = { ...depositOptions, methods: depositOptions.methods.map((method) => method.id === 'bank'
  ? { ...method, fees: { providerMinor: 25, brokerageMinor: 10 } } : method) }
const repository = new MockFinancialRepository(() => storage, () => {}, options)
const deposits = createMockDeposits(repository, (id) => id === owner,
  async (id, s) => (await demoServices.accounts.list(id, s)).items,
  { eligibility: async () => ({ state: 'eligible', verificationStatus: 'approved' }) }, options)
const before = await demoServices.dashboard.summary(owner, signal)
const historyBefore = await demoServices.dashboard.performance(owner, '1M', signal)
const accountHistoryBefore = await demoServices.accounts.performance(owner, 'live-start', '1M', signal)
const request = await deposits.submit(owner, { accountId: 'live-start', methodId: 'bank', amount: '125.50' },
  '00000000-0000-4000-8000-000000000001', signal)
assert.equal((await demoServices.dashboard.summary(owner, signal)).balance.minor, before.balance.minor)
await repository.transition(owner, { reviewerId: 'fixture-reviewer', transactionId: request.id, status: 'completed' }, ['finance:simulate'])
await repository.transition(owner, { reviewerId: 'fixture-reviewer', transactionId: request.id, status: 'completed' }, ['finance:simulate'])
const account = await demoServices.accounts.detail(owner, 'live-start', signal)
const list = (await demoServices.accounts.list(owner, signal)).items
const summary = await demoServices.dashboard.summary(owner, signal)
const transactions = (await demoServices.transactions.recent(owner, signal)).items
const notices = (await demoServices.dashboard.notifications(owner, signal)).items
assert.equal(account.balance.minor, 162550)
assert.equal(account.equity.minor, 162550)
assert.equal(list.find((item) => item.id === 'live-start').balance.minor, 162550)
assert.equal(list.find((item) => item.id === 'demo-start').balance.minor, 1000000)
assert.equal(summary.balance.minor, before.balance.minor + 12550)
assert.equal(summary.floatingProfit.minor, before.floatingProfit.minor)
assert.equal(transactions.find((item) => item.id === request.id).status, 'completed')
assert.equal(notices.find((item) => item.href?.endsWith(request.id)).title, 'Deposit · completed')
assert.equal((await demoServices.deposits.forAccount(owner, 'live-start', signal))[0].id, request.id)
assert.equal(new MockFinancialRepository(() => storage, () => {}, options).read(owner).movements.length, 1)
assert.deepEqual(await demoServices.dashboard.performance(owner, '1M', signal), historyBefore)
assert.deepEqual(await demoServices.accounts.performance(owner, 'live-start', '1M', signal), accountHistoryBefore)
console.log('Completed deposit synchronizes account, list, dashboard, transactions and notifications exactly once')
