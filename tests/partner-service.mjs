/* global console, AbortController, crypto, structuredClone */
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({
  resolve(s, c, next) {
    try {
      return next(s, c)
    } catch (e) {
      if (s.startsWith('.') && !s.endsWith('.ts')) return next(s + '.ts', c)
      throw e
    }
  },
})
const { createPartnerService } = await import('../src/dashboard/partner/mock.ts')
const { totals, trend, validateBook } = await import('../src/dashboard/partner/model.ts')
const owner = 'demo-client',
  signal = new AbortController().signal
const store = new Map()
const storage = () => ({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) })
const { MockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockWithdrawals } = await import('../src/dashboard/mockWithdrawals.ts')
const { createMockTransfers } = await import('../src/dashboard/mockTransfers.ts')
const repo = new MockFinancialRepository(storage)
const money = (minor) => ({ currency: 'USD', minor })
const accounts = ['a', 'b'].map((id) => ({
  id,
  reference: id.toUpperCase(),
  name: 'Fox Prime',
  kind: 'live',
  platform: 'MT5',
  status: 'active',
  balance: money(350000),
  equity: money(350000),
  usedMargin: money(0),
  leverage: '1:500',
}))
const args = [
  repo,
  (id) => id === owner,
  () => accounts,
  () => ({ state: 'eligible', verificationStatus: 'approved' }),
  () => 'clear',
]
await createMockWithdrawals(...args).submit(
  owner,
  {
    accountId: 'a',
    methodId: 'bank',
    destinationId: 'sample-bank-1',
    amount: '1000',
  },
  crypto.randomUUID(),
  signal,
)
await createMockTransfers(...args).submit(
  owner,
  {
    sourceId: 'a',
    destinationId: 'b',
    amount: '500',
  },
  crypto.randomUUID(),
  signal,
)
const ledger = structuredClone(repo.read(owner))
const balances = repo.applyBalances(owner, accounts)
assert.deepEqual(
  balances.map((a) => a.balance.minor),
  [300000, 400000],
)
const service = createPartnerService(undefined, storage)
const read = () => service.read(owner, signal)
const data = await read()
assert.equal(data.profile.status, 'Active')
await assert.rejects(service.read('other', signal))
for (const status of ['Restricted', 'Pending', 'Suspended', 'Rejected', 'Not enrolled']) {
  const s = createPartnerService({ ...data.profile, status }, storage)
  assert.equal((await s.read(owner, signal)).clients.length, 0)
  await assert.rejects(s.campaign(owner, 'Summer'))
  if (status === 'Not enrolled') {
    await s.apply(owner)
    await assert.rejects(s.apply(owner))
    assert.equal((await s.read(owner, signal)).profile.status, 'Pending')
  }
}
const sum = totals(data.commissions)
assert.equal(
  trend(data.commissions, 365).reduce((a, b) => a + b.equity.minor, 0),
  sum.earned,
)
console.log(sum)
await service.campaign(owner, 'Winter Webinar')
await assert.rejects(service.campaign(owner, 'winter-webinar'))
await assert.rejects(service.campaign(owner, 'javascript:bad'))
const restored = await createPartnerService(undefined, storage).read(owner, signal)
assert.equal(restored.links[1].url, 'https://example.invalid/join?ref=FX45678&campaign=winter-webinar')
assert.equal(
  restored.links.reduce((n, l) => n + restored.clients.filter((c) => c.campaign === l.id).length, 0),
  18,
)
assert.ok(restored.clients.every((c) => c.id.includes('••') && !('email' in c)))
const reloaded = new MockFinancialRepository(storage)
assert.deepEqual(reloaded.read(owner), ledger)
assert.deepEqual(reloaded.applyBalances(owner, accounts), balances)
await assert.rejects(service.campaign('other', 'Invalid'))
const other = createPartnerService({ ...data.profile, id: 'IB-00001', owner: 'other' }, storage)
assert.equal((await other.read('other', signal)).links.length, 2)
assert.ok(data.activity.every((item) => item.href.startsWith('/client/partner/')))
const first = data.commissions[0]
assert.deepEqual(sum, { Pending: 32125, Approved: 69750, Paid: 109575, Rejected: 35800, earned: 179325 })
assert.throws(() => totals([first, { ...first, id: 'new' }]))
assert.throws(() => totals([first, { ...first, event: 'new' }]))
assert.throws(() =>
  totals([{ ...first, status: 'Paid', history: [first.history[0], { status: 'Paid', at: first.date }] }]),
)
assert.throws(() => totals([{ ...first, status: 'Reversed' }]))
assert.equal(service.approve, undefined)
assert.equal(service.pay, undefined)
first.amount.minor = 1
assert.equal(totals((await read()).commissions).earned, sum.earned)
for (const parent of ['other', data.network[0].id])
  assert.throws(() => validateBook(data.profile.id, { ...data, network: [{ ...data.network[0], parent }] }))
assert.equal(new Set(data.activity.map((a) => a.id)).size, data.activity.length)
assert.equal(data.network.length, 8)
assert.ok(data.network.every((a) => a.parent === data.profile.id))
console.log('Partner checks passed')
