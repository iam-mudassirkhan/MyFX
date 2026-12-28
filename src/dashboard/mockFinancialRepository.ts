import { assertTransactionTransition, depositOptions, depositQuote, safeAdd } from './depositConfig'
import type { BalanceMovement, DepositDraft, DepositOptions, DepositRequest, FinancialReview, TransactionStatus } from './financialDomain'
import type { TradingAccount } from './domain'
import { browserMockStorage, withMockLock, type MockStoragePort } from './mockStorage'

export const financialStorePrefix = 'foxnance.demo-financial.v1.'
export const financialStoreEvent = 'foxnance:demo-financial-changed'
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
export interface FinancialRecord {
  version: 1
  ownerId: string
  deposits: DepositRequest[]
  movements: BalanceMovement[]
}
const statuses: TransactionStatus[] = ['pending', 'processing', 'completed', 'failed', 'rejected', 'cancelled', 'expired']
function validMoney(value: { minor: number; currency: string } | null) {
  return value === null || (value.currency === 'USD' && Number.isSafeInteger(value.minor) && value.minor >= 0)
}
export class MockFinancialRepository {
  private memory = new Map<string, FinancialRecord>()
  private unavailable = new Set<string>()
  private storage: () => MockStoragePort | null
  private notify: () => void
  private options: DepositOptions
  constructor(storage: () => MockStoragePort | null = browserMockStorage, notify: () => void = () => {},
    options: DepositOptions = depositOptions) {
    this.storage = storage
    this.notify = notify
    this.options = options
  }
  private key(owner: string) { return financialStorePrefix + encodeURIComponent(owner) }
  read(owner: string): FinancialRecord {
    const key = this.key(owner)
    const empty = (): FinancialRecord => ({ version: 1, ownerId: owner, deposits: [], movements: [] })
    if (this.unavailable.has(key)) return this.memory.get(key) ?? empty()
    let raw: string | null
    try {
      const storage = this.storage()
      if (!storage) throw new Error('Storage unavailable')
      raw = storage.getItem(key)
    } catch { this.unavailable.add(key); return this.memory.get(key) ?? empty() }
    if (raw === null) return empty()
    const record = JSON.parse(raw) as FinancialRecord
    if (record.version !== 1 || record.ownerId !== owner || !Array.isArray(record.deposits) || !Array.isArray(record.movements)) throw new Error('Invalid financial record.')
    const ids = new Set<string>(), keys = new Set<string>(), moved = new Set<string>()
    for (const d of record.deposits) {
      if (d.ownerId !== owner || !uuid.test(d.idempotencyKey) || d.id !== 'dep-' + d.idempotencyKey ||
        ids.has(d.id) || keys.has(d.idempotencyKey) || typeof d.accountId !== 'string' ||
        !this.options.methods.some((m) => m.id === d.methodId) || !statuses.includes(d.status) ||
        !Number.isFinite(Date.parse(d.createdAt)) || !Array.isArray(d.history) || !d.history.length ||
        d.history.some((h) => !statuses.includes(h.status) || !Number.isFinite(Date.parse(h.at))) ||
        d.history.at(-1)?.status !== d.status || !d.amounts?.requested || d.amounts.requested.minor <= 0 ||
        ![d.amounts.requested, d.amounts.providerFee, d.amounts.brokerageFee, d.amounts.payable, d.amounts.credited].every(validMoney)) throw new Error('Invalid deposit record.')
      ids.add(d.id); keys.add(d.idempotencyKey)
    }
    for (const m of record.movements) {
      const d = record.deposits.find((item) => item.id === m.transactionId)
      if (!d || d.status !== 'completed' || moved.has(d.id) || m.id !== 'credit-' + d.id ||
        m.accountId !== d.accountId || !d.amounts.credited || m.amount?.minor !== d.amounts.credited.minor ||
        !validMoney(m.amount) || !Number.isFinite(Date.parse(m.at))) throw new Error('Invalid balance movement.')
      moved.add(d.id)
    }
    if (record.deposits.some((d) => d.status === 'completed' && !moved.has(d.id))) throw new Error('Missing balance movement.')
    this.memory.set(key, record)
    return record
  }
  private update<T>(owner: string, change: (r: FinancialRecord) => { record: FinancialRecord; result: T }): Promise<T> {
    const key = this.key(owner)
    return withMockLock(key, () => {
      const previous = this.read(owner)
      const { record, result } = change(previous)
      if (record === previous) return result
      try {
        const storage = this.storage()
        if (!storage || this.unavailable.has(key)) throw new Error('Storage unavailable')
        storage.setItem(key, JSON.stringify(record))
      } catch { this.unavailable.add(key) }
      this.memory.set(key, record)
      this.notify()
      return result
    })
  }
  submit(owner: string, draft: DepositDraft, key: string) {
    if (!uuid.test(key) || !draft.accountId) throw new Error('Invalid deposit reference.')
    const amounts = depositQuote(draft, this.options)
    return this.update(owner, (record) => {
      const existing = record.deposits.find((d) => d.idempotencyKey === key)
      if (existing) {
        if (existing.accountId !== draft.accountId || existing.methodId !== draft.methodId ||
          existing.amounts.requested.minor !== amounts.requested.minor) throw new Error('Reference already used.')
        return { record, result: existing }
      }
      const at = new Date().toISOString()
      const request: DepositRequest = { id: 'dep-' + key, ownerId: owner, idempotencyKey: key, accountId: draft.accountId,
        methodId: draft.methodId, amounts, status: 'pending', createdAt: at, history: [{ status: 'pending', at }] }
      return { record: { ...record, deposits: [...record.deposits, request] }, result: request }
    })
  }
  // Only isolated simulation fixtures or a future authorized server adapter may call this boundary.
  transition(owner: string, review: FinancialReview, permissions: readonly string[]) {
    if (!review.reviewerId || review.reviewerId === owner || !permissions.includes('finance:simulate')) throw new Error('Authorized review required.')
    return this.update(owner, (record) => {
      const current = record.deposits.find((d) => d.id === review.transactionId)
      if (!current) throw new Error('Deposit unavailable.')
      if (current.status === review.status) return { record, result: current }
      assertTransactionTransition(current.status, review.status)
      const at = new Date().toISOString()
      const next = { ...current, status: review.status, history: [...current.history, { status: review.status, at }] }
      let movements = record.movements
      if (review.status === 'completed') {
        if (movements.some((m) => m.transactionId === current.id)) throw new Error('Deposit already credited.')
        // Unknown fees cannot be treated as a confirmed credit.
        if (!current.amounts.credited) throw new Error('A confirmed credit amount is required.')
        movements = [...movements, { id: 'credit-' + current.id, transactionId: current.id, accountId: current.accountId,
          amount: current.amounts.credited, at }]
      }
      return { record: { ...record, deposits: record.deposits.map((d) => d.id === current.id ? next : d), movements }, result: next }
    })
  }
  applyBalances(owner: string, accounts: readonly TradingAccount[]): TradingAccount[] {
    const movements = this.read(owner).movements
    return accounts.map((account) => {
      if (account.kind !== 'live') return account
      const credit = movements.filter((m) => m.accountId === account.id).reduce((sum, m) => safeAdd(sum, m.amount.minor), 0)
      if (!credit) return account
      const balance = safeAdd(account.balance.minor, credit), equity = safeAdd(account.equity.minor, credit)
      const marginLevelBasisPoints = account.usedMargin.minor > 0
        ? Number(BigInt(equity) * 10000n / BigInt(account.usedMargin.minor)) : undefined
      return { ...account, balance: { ...account.balance, minor: balance }, equity: { ...account.equity, minor: equity },
        marginLevelBasisPoints }
    })
  }
}
export const mockFinancialRepository = new MockFinancialRepository(browserMockStorage,
  () => window.dispatchEvent(new Event(financialStoreEvent)))
