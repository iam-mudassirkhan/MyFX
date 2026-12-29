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
const { boundary, datePreset, decimal } = await import('../src/dashboard/reports/model.ts')
const { reconcile, activityTotals, createReportService } = await import('../src/dashboard/reports/service.ts')
const { csvReport } = await import('../src/dashboard/reports/export.ts')
assert.equal(boundary('2024-02-29', true) - boundary('2024-02-29'), 86400000)
assert.throws(() => boundary('2025-02-29'))
assert.deepEqual(datePreset('Last Month', new Date('2026-01-01T01:00:00Z')), {
  from: '2025-12-01',
  to: '2025-12-31',
})
assert.deepEqual(datePreset('Last 7 Days', new Date('2026-01-01T01:00:00Z')), {
  from: '2025-12-26',
  to: '2026-01-01',
})
assert.equal(decimal(-101), '-1.01')
assert.throws(() => decimal(1.5))
assert.equal(reconcile(10000, [500, -200], true), 10300)
assert.equal(reconcile(10000, [500], false), null)
assert.equal(reconcile(null, [500], true), null)
assert.throws(() => reconcile(Number.MAX_SAFE_INTEGER, [1], true))
const tx = (id, type, status, minor, extra = {}) => ({
  id,
  type,
  status,
  amount: { minor, currency: 'USD' },
  requested: { minor, currency: 'USD' },
  ...extra,
})
const rows = [
  tx('1', 'deposit', 'completed', 1000),
  tx('2', 'withdrawal', 'completed', -400),
  tx('3', 'transfer', 'completed', 300, { destinationId: 'b' }),
  tx('4', 'deposit', 'pending', 800),
  tx('5', 'withdrawal', 'rejected', -900),
]
assert.deepEqual(activityTotals(rows, 'b'), {
  deposits: 1000,
  withdrawals: 400,
  incoming: 300,
  outgoing: 0,
  unknownTransfer: 0,
  fees: 0,
  pending: 1,
})
assert.throws(() => activityTotals([rows[0], rows[0]], 'a'))
assert.throws(() =>
  activityTotals([{ ...rows[0], requested: rows[0].amount, amount: { minor: 100, currency: 'EUR' } }], 'a'),
)
const feeRows = [
  tx('fee-deposit', 'deposit', 'completed', 1000, { fee: { minor: 25, currency: 'USD' } }),
  tx('fee-withdrawal', 'withdrawal', 'completed', -425, {
    requested: { minor: 400, currency: 'USD' },
    fee: { minor: 25, currency: 'USD' },
  }),
]
assert.deepEqual(activityTotals(feeRows, 'a'), {
  deposits: 1000,
  withdrawals: 400,
  incoming: 0,
  outgoing: 0,
  unknownTransfer: 0,
  fees: 50,
  pending: 0,
})
const s = {
  title: 'Report',
  type: 'transactions',
  scope: 'A',
  from: '2026-01-01',
  to: '2026-01-31',
  generated: 'now',
  currency: 'USD',
  notice: 'demo',
  summary: [],
  columns: ['Text', 'Amount'],
  rows: [
    ['=SUM(1,2)', '-4.00'],
    ['a"b\nc', '2.00'],
  ],
}
const csv = csvReport(s)
assert.ok(csv.startsWith('\uFEFF'))
assert.ok(csv.includes('"Report currency"') && csv.includes('"USD"'))
assert.ok(csv.includes('"\'=SUM(1,2)"'))
assert.ok(csv.includes('"-4.00"'))
assert.ok(csv.includes('"a""b\nc"'))
const signal = new AbortController().signal
const accounts = [
  { id: 'a', reference: 'A', kind: 'live' },
  { id: 'b', reference: 'B', kind: 'live' },
]
const services = {
  accounts: {
    list: async (owner) => {
      if (owner !== 'owner') throw Error('Unauthorized')
      return { items: accounts }
    },
  },
  history: {
    list: async () => ({
      items: rows.map((r) => ({
        ...r,
        accountId: 'a',
        accountReference: 'A',
        createdAt: '2026-01-02T00:00:00Z',
        requested: r.amount,
        fee: null,
        method: 'sample',
      })),
    }),
  },
  withdrawals: { accounts: async () => [] },
}
const report = createReportService(() => services)
const query = { type: 'transactions', account: 'all-live', from: '2026-01-01', to: '2026-01-31' }
const before = JSON.stringify(rows)
const result = await report.generate('owner', query, signal)
assert.equal(result.rows.length, 5)
assert.equal(result.summary.find((s) => s.label === 'Net external funding before fees').value, '6.00 USD')
assert.equal(result.summary.find((s) => s.label === 'Internal transfers (volume)').value, '3.00 USD')
assert.equal(JSON.stringify(rows), before)
await assert.rejects(report.generate('other', query, signal))
await assert.rejects(report.generate('owner', { ...query, account: 'foreign' }, signal))
await assert.rejects(report.generate('owner', { ...query, from: '2026-02-01' }, signal))
await assert.rejects(report.generate('owner', { ...query, status: 'invalid' }, signal))
for (const status of ['information_required', 'reconciliation_required', 'expired']) {
  await report.generate('owner', { ...query, status }, signal)
}
console.log('Report service checks passed')
const { MockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockWithdrawals } = await import('../src/dashboard/mockWithdrawals.ts')
const { createMockTransfers } = await import('../src/dashboard/mockTransfers.ts')
const { createMockHistory } = await import('../src/dashboard/mockHistory.ts')
const { createPartnerService } = await import('../src/dashboard/partner/mock.ts')
const storage = new Map()
const port = () => ({ getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) })
const repo = new MockFinancialRepository(port)
const owner = 'demo-client'
const usd = (minor) => ({ minor, currency: 'USD' })
const live = ['a', 'b'].map((id) => ({
  id,
  reference: id.toUpperCase(),
  name: 'Fox Prime',
  kind: 'live',
  platform: 'MT5',
  status: 'active',
  balance: usd(350000),
  equity: usd(350000),
  usedMargin: usd(0),
  leverage: '1:500',
}))
const args = [
  repo,
  (id) => id === owner,
  () => live,
  () => ({ state: 'eligible', verificationStatus: 'approved' }),
  () => 'clear',
]
const withdrawals = createMockWithdrawals(...args)
const transfers = createMockTransfers(...args)
await withdrawals.submit(
  owner,
  { accountId: 'a', methodId: 'bank', destinationId: 'sample-bank-1', amount: '1000' },
  crypto.randomUUID(),
  signal,
)
await transfers.submit(owner, { sourceId: 'a', destinationId: 'b', amount: '500' }, crypto.randomUUID(), signal)
const history = createMockHistory(
  repo,
  (id) => id === owner,
  () => live,
  [],
)
const partner = createPartnerService(undefined, port)
const actual = createReportService(() => ({
  accounts: {
    list: async (id) => {
      if (id !== owner) throw Error('Unauthorized')
      return { items: live }
    },
  },
  history,
  withdrawals,
  partner,
}))
const ledgerBefore = JSON.stringify([...storage])
const now = new Date().toISOString().slice(0, 10)
for (const type of ['account-statement', 'transactions', 'deposits', 'withdrawals', 'transfers']) {
  const r = await actual.generate(owner, { type, account: 'all-live', from: '2020-01-01', to: now }, signal)
  assert.ok(r.rows.every((row) => row.length === r.columns.length))
}
const liveQuery = { type: 'account-statement', account: 'all-live', from: now, to: now }
const total = (report, label) => report.summary.find((s) => s.label === label)?.value
const all = await actual.generate(owner, liveQuery, signal)
assert.equal(total(all, 'Internal transfers (volume)'), '500.00 USD')
assert.equal(total(all, 'Net external funding before fees'), '0.00 USD')
assert.equal(total(all, 'Pending withdrawals requested'), '1000.00 USD')
assert.equal(total(all, 'Opening balance'), 'Unavailable')
assert.equal(total(all, 'Closing balance'), 'Unavailable')
const source = await actual.generate(owner, { ...liveQuery, account: 'a' }, signal)
const destination = await actual.generate(owner, { ...liveQuery, account: 'b' }, signal)
assert.equal(total(source, 'Outgoing transfers'), '500.00 USD')
assert.equal(total(destination, 'Incoming transfers'), '500.00 USD')
assert.equal(total(destination, 'Net external funding before fees'), '0.00 USD')
const previous = await actual.generate(owner, { ...liveQuery, from: '2020-01-01', to: '2020-01-01' }, signal)
assert.equal(previous.rows.length, 0)
await assert.rejects(actual.generate(owner, { ...liveQuery, account: 'foreign' }, signal))
const commission = await actual.generate(
  owner,
  { type: 'commissions', account: 'partner', from: '2025-01-01', to: '2026-12-31' },
  signal,
)
assert.equal(commission.summary.find((s) => s.label === 'Earned (approved + paid)').value, '1793.25 USD')
assert.equal(JSON.stringify([...storage]), ledgerBefore)
assert.deepEqual(
  repo.applyBalances(owner, live).map((a) => a.balance.minor),
  [300000, 400000],
)
await assert.rejects(
  actual.generate('other', { type: 'commissions', account: 'partner', from: '2025-01-01', to: '2026-12-31' }, signal),
)
console.log('Shared ledger, reservation and commission isolation passed')
