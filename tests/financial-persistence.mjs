import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return next(specifier + '.ts', context)
    throw error
  }
} })
const { MockFinancialRepository, financialStorePrefix } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockWithdrawals, createMockWithdrawalOperations } = await import('../src/dashboard/mockWithdrawals.ts')
const { createMockDeposits } = await import('../src/dashboard/mockDeposits.ts')
const { createMockTransfers } = await import('../src/dashboard/mockTransfers.ts')
const { depositOptions } = await import('../src/dashboard/depositConfig.ts')

const owner = 'persistence-fixture'
const signal = new AbortController().signal
const uuid = (number) => '00000000-0000-4000-8000-' + String(number).padStart(12, '0')
const storeKey = financialStorePrefix + owner
const storage = new Map()
let failWrite = false, failRead = false, attemptedWrites = 0, published = 0
const port = {
  getItem(key) {
    if (failRead) throw new Error('Synthetic read fault')
    return storage.get(key) ?? null
  },
  setItem(key, value) {
    attemptedWrites++
    if (failWrite) throw new DOMException('Synthetic quota fault', 'QuotaExceededError')
    storage.set(key, value)
  },
}
const usd = (minor) => ({ minor, currency: 'USD' })
const account = (id) => ({ id, reference: id, kind: 'live', status: 'active', name: 'Sample',
  platform: 'MT5', balance: usd(150000), equity: usd(150000), usedMargin: usd(0), leverage: '1:500' })
const accounts = [account('start'), account('prime')]
const approved = () => ({ state: 'eligible', verificationStatus: 'approved' })
const authorized = (id) => id === owner
const config = { ...depositOptions, methods: depositOptions.methods.map((method) =>
  ({ ...method, fees: { providerMinor: 0, brokerageMinor: 0 } })) }
const repo = new MockFinancialRepository(() => port, () => published++, config)
const peer = new MockFinancialRepository(() => port, () => published++, config)
const createWithdrawal = (repository) => createMockWithdrawals(repository, authorized, () => accounts, approved, () => 'clear')
const withdrawals = createWithdrawal(repo)
const peerWithdrawals = createWithdrawal(peer)
const deposits = createMockDeposits(repo, authorized, async () => accounts, { eligibility: approved }, config)
const transfers = createMockTransfers(repo, authorized, () => accounts, approved, () => 'clear')
const draft = { accountId: 'start', methodId: 'bank', destinationId: 'sample-bank-1', amount: '400.00' }
const depositDraft = { accountId: 'start', methodId: 'bank', amount: '125.50' }
const transferDraft = { sourceId: 'start', destinationId: 'prime', amount: '100.00' }
const funds = async () => (await peerWithdrawals.accounts(owner, signal))[0].funds
const expectWriteFailure = (work) => assert.rejects(work, /could not save/i)

failWrite = true
await expectWriteFailure(withdrawals.submit(owner, draft, uuid(1), signal))
await expectWriteFailure(deposits.submit(owner, depositDraft, uuid(2), signal))
await expectWriteFailure(transfers.submit(owner, transferDraft, uuid(3), signal))
assert.equal(published, 0)
assert.equal(storage.has(storeKey), false)
assert.equal((await funds()).reserved.minor, 0)
assert.deepEqual(peer.applyBalances(owner, accounts).map(({ balance }) => balance.minor), [150000, 150000])

failWrite = false
const [first, replay] = await Promise.all([
  withdrawals.submit(owner, draft, uuid(1), signal),
  peerWithdrawals.submit(owner, draft, uuid(1), signal),
])
assert.equal(first.id, replay.id)
assert.equal(peer.read(owner).withdrawals.length, 1)
assert.equal((await funds()).reserved.minor, 40000)
assert.equal((await funds()).available.minor, 110000)
assert.equal(published, 1)

const pendingRecord = storage.get(storeKey)
const lastAttempts = attemptedWrites
failRead = true
await assert.rejects(withdrawals.submit(owner, draft, uuid(4), signal), /storage is unavailable/i)
assert.equal(attemptedWrites, lastAttempts)
failRead = false
failWrite = true
await expectWriteFailure(withdrawals.cancel(owner, first.id, signal))
assert.equal(storage.get(storeKey), pendingRecord)
assert.equal(published, 1)
assert.equal((await funds()).reserved.minor, 40000)

failWrite = false
await Promise.all([withdrawals.cancel(owner, first.id, signal), peerWithdrawals.cancel(owner, first.id, signal)])
assert.equal((await funds()).reserved.minor, 0)
assert.equal(peer.read(owner).withdrawals[0].history.length, 2)
const deposit = await deposits.submit(owner, depositDraft, uuid(2), signal)
const settleDeposit = (repository) => repository.transition(owner, {
  transactionId: deposit.id, reviewerId: 'test-reviewer', status: 'completed',
}, ['finance:simulate'])
const savedDeposit = storage.get(storeKey)
const beforeDepositNotice = published
failWrite = true
await expectWriteFailure(settleDeposit(repo))
assert.equal(storage.get(storeKey), savedDeposit)
assert.equal(peer.read(owner).deposits[0].status, 'pending')
assert.equal(published, beforeDepositNotice)
assert.equal((await funds()).available.minor, 150000)

failWrite = false
await Promise.all([settleDeposit(repo), settleDeposit(peer)])
const transfer = await transfers.submit(owner, transferDraft, uuid(3), signal)
assert.equal((await transfers.submit(owner, transferDraft, uuid(3), signal)).id, transfer.id)
assert.equal(peer.read(owner).movements.length, 3)
assert.deepEqual(peer.applyBalances(owner, accounts).map(({ balance }) => balance.minor), [152550, 160000])

const paying = await withdrawals.submit(owner, draft, uuid(4), signal)
const { review, payouts } = createMockWithdrawalOperations(repo)
const { payouts: otherPayouts } = createMockWithdrawalOperations(peer)
const reviewer = { id: 'test-reviewer', permissions: ['finance:review-withdrawal'] }
const executor = { id: 'test-payer', permissions: ['finance:execute-payout'] }
const attemptId = 'isolated-payout'
await review.decide(reviewer, owner, paying.id, { status: 'approved' })
await payouts.record(executor, owner, paying.id, { status: 'processing', attemptId })
const savedPayout = storage.get(storeKey)
const beforePayoutNotice = published
const complete = (service) => service.record(executor, owner, paying.id, { status: 'completed', attemptId })
failWrite = true
await expectWriteFailure(complete(payouts))
assert.equal(storage.get(storeKey), savedPayout)
assert.equal(published, beforePayoutNotice)
assert.equal((await funds()).reserved.minor, 40000)
assert.equal(peer.read(owner).withdrawals.at(-1).status, 'processing')
assert.equal(peer.read(owner).movements.length, 3)

failWrite = false
await Promise.all([complete(payouts), complete(otherPayouts)])
const fresh = new MockFinancialRepository(() => port, () => {}, config)
assert.equal((await createWithdrawal(fresh).accounts(owner, signal))[0].funds.reserved.minor, 0)
assert.equal(fresh.read(owner).movements.filter(({ transactionId }) => transactionId === paying.id).length, 1)
assert.deepEqual(fresh.applyBalances(owner, accounts).map(({ balance }) => balance.minor), [112550, 160000])
console.log('Financial read/write faults, durable holds and releases, and exactly-once retries passed')
