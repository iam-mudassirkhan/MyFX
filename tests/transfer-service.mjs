import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return next(specifier + '.ts', context)
    throw error
  }
} })
const { MockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockTransfers } = await import('../src/dashboard/mockTransfers.ts')
const { createMockWithdrawals } = await import('../src/dashboard/mockWithdrawals.ts')
const { transferOptions } = await import('../src/dashboard/transferConfig.ts')
const owner = 'fixture-client', signal = new AbortController().signal
const key = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const money = (minor) => ({ minor, currency: 'USD' })
const first = { id: 'a', reference: 'A', name: 'Fox Prime', kind: 'live', platform: 'MT5', status: 'active',
  balance: money(350000), equity: money(380000), usedMargin: money(0), leverage: '1:500' }
const accounts = [first, { ...first, id: 'b', reference: 'B', balance: money(150000), equity: money(150000) },
  { ...first, id: 'pending', status: 'pending' }, { ...first, id: 'restricted', status: 'restricted' },
  { ...first, id: 'demo', kind: 'demo' }, { ...first, id: 'margin', usedMargin: money(100) },
  { ...first, id: 'unknown' }, { ...first, id: 'open' }]
const memory = new Map()
const storage = () => ({ getItem: k => memory.get(k) ?? null, setItem: (k,v) => memory.set(k,v) })
const repo = new MockFinancialRepository(storage)
let kyc = { state: 'eligible', verificationStatus: 'approved' }
const positions = a => a.id === 'unknown' ? 'unknown' : a.id === 'open' ? 'open' : 'clear'
const auth = id => id === owner
const transfer = createMockTransfers(repo, auth, () => accounts, () => kyc, positions)
const withdrawals = createMockWithdrawals(repo, auth, () => accounts, () => kyc, positions)
const draft = { sourceId: 'a', destinationId: 'b', amount: '500' }
for (const state of ['verification_required', 'verification_pending', 'restricted']) {
  kyc = { state }
  await assert.rejects(transfer.submit(owner, draft, key(1), signal))
}
kyc = { state: 'eligible', verificationStatus: 'approved' }
for (const id of ['foreign', 'pending', 'restricted', 'demo', 'margin', 'unknown', 'open'])
  await assert.rejects(transfer.submit(owner, { ...draft, sourceId: id }, key(1), signal))
for (const id of ['a', 'foreign', 'pending', 'restricted', 'demo'])
  await assert.rejects(transfer.submit(owner, { ...draft, destinationId: id }, key(1), signal))
await assert.rejects(transfer.submit('other', draft, key(1), signal))
for (const amount of ['0','-1','1.234','1e2','9007199254740992','0.01','10001'])
  await assert.rejects(transfer.submit(owner, { ...draft, amount }, key(1), signal))
const wd = await withdrawals.submit(owner, { accountId: 'a', methodId: 'bank', destinationId: 'sample-bank-1', amount: '1000' }, key(2), signal)
await assert.rejects(transfer.submit(owner, { ...draft, amount: '3000' }, key(3), signal), /Insufficient/)
const [a, replay] = await Promise.all([transfer.submit(owner, draft, key(4), signal), transfer.submit(owner, draft, key(4), signal)])
assert.equal(a.id, replay.id)
let record = repo.read(owner)
assert.equal(record.movements.length, 2)
assert.deepEqual(repo.applyBalances(owner, accounts).slice(0,2).map(a => a.balance.minor), [300000,200000])
assert.equal((await transfer.accounts(owner, signal))[0].funds.reserved.minor, 100000)
assert.equal((await withdrawals.detail(owner, wd.id, signal)).status, 'pending_review')
await assert.rejects(transfer.submit(owner, { ...draft, amount: '501' }, key(4), signal))
const actor = { id: 'processor', permissions: ['finance:simulate-transfer'] }
await transfer.process(owner, a.id, 'completed', actor)
assert.equal(repo.read(owner).movements.length, 2)
await assert.rejects(transfer.process(owner, a.id, 'failed', actor))
const selected = await transfer.accounts(owner, signal)
assert.throws(() => transfer.quote(draft, selected, { ...transferOptions, feeMinor: null }))
assert.equal(transfer.quote(draft, selected, { ...transferOptions, feeMinor: 100 }).debit.minor, 50100)
const pending = createMockTransfers(repo, auth, () => accounts, () => kyc, positions, transferOptions, false)
const p = await pending.submit(owner, { ...draft, amount: '100' }, key(5), signal)
assert.equal((await withdrawals.accounts(owner, signal))[0].funds.reserved.minor, 110000)
await pending.process(owner, p.id, 'processing', actor)
await pending.process(owner, p.id, 'reconciliation_required', actor)
await pending.process(owner, p.id, 'completed', actor)
await pending.process(owner, p.id, 'completed', actor)
assert.equal(repo.read(owner).movements.length, 4)
assert.equal((await withdrawals.accounts(owner, signal))[0].funds.reserved.minor, 100000)
const results = await Promise.allSettled([
  transfer.submit(owner, { ...draft, amount: '1500' }, key(6), signal),
  withdrawals.submit(owner, { accountId: 'a', methodId: 'bank', destinationId: 'sample-bank-1', amount: '1500' }, key(7), signal),
])
assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
record = new MockFinancialRepository(storage).read(owner)
assert.equal(record.movements.filter(m => m.transactionId === a.id).length, 2)
const old = new Map([[ 'foxnance.demo-financial.v1.' + owner, JSON.stringify({ version: 1, ownerId: owner, deposits: [], withdrawals: [], movements: [] }) ]])
const migrated = new MockFinancialRepository(() => ({ getItem: k => old.get(k) ?? null, setItem: (k,v) => old.set(k,v) })).read(owner)
assert.deepEqual(migrated.transfers, [])
assert.deepEqual(repo.read('other').movements, [])
const feeService = createMockTransfers(repo, auth, () => accounts, () => kyc, positions, { ...transferOptions, feeMinor: 100 })
const feeTransfer = await feeService.submit(owner, { ...draft, amount: '1' }, key(9), signal)
const feeMoves = repo.read(owner).movements.filter(m => m.transactionId === feeTransfer.id)
assert.equal(feeMoves.length, 3)
assert.equal(feeMoves.reduce((sum,m) => sum + m.amount.minor, 0), 0)
assert.equal(feeMoves.find(m=>m.accountId === 'simulation-transfer-fees').amount.minor, 100)
console.log('Internal transfer service, reservation, concurrency, settlement and migration checks passed')
