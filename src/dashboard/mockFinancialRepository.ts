import { assertTransactionTransition, depositOptions, depositQuote, parseAmount } from './depositConfig'
import type { BalanceMovement, DepositDraft, DepositOptions, DepositRequest, FinancialReview, TransactionStatus } from './financialDomain'
import type { TradingAccount } from './domain'
import { assertWithdrawalTransition, canCancelWithdrawal, withdrawalLabels } from './withdrawalConfig'
import type { PayoutOutcome, WithdrawalDraft, WithdrawalEvent, WithdrawalRequest, WithdrawalReviewDecision, WithdrawalReviewer } from './withdrawalDomain'
import type { InternalTransfer, TransferStatus, TransferDraft } from './transferDomain'
import { assertTransferTransition, transferLabels } from './transferConfig'
import { browserMockStorage, withMockLock, type MockStoragePort } from './mockStorage'

export const financialStorePrefix = 'foxnance.demo-financial.v1.'
export const financialStoreEvent = 'foxnance:demo-financial-changed'
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
export interface FinancialRecord {
  version: 1
  ownerId: string
  deposits: DepositRequest[]
  withdrawals: WithdrawalRequest[]
  transfers: InternalTransfer[]
  movements: BalanceMovement[]
}
const statuses: TransactionStatus[] = ['pending', 'processing', 'completed', 'failed', 'rejected', 'cancelled', 'expired']
function validMoney(value: { minor: number; currency: string } | null) {
  return value === null || (value.currency === 'USD' && Number.isSafeInteger(value.minor) && value.minor >= 0)
}
function authorizeWithdrawalActor(reviewer: WithdrawalReviewer, owner: string, permission: string) {
  if (!reviewer.id || reviewer.id === owner || !reviewer.permissions.includes(permission)) throw new Error('Authorized reviewer required.')
}
function validateWithdrawalRecord(request: WithdrawalRequest, owner: string) {
  if (!request || request.ownerId !== owner || !uuid.test(request.idempotencyKey) || request.id !== 'wd-' + request.idempotencyKey ||
    typeof request.accountId !== 'string' || !request.accountId || !['bank', 'wallet', 'digital'].includes(request.methodId) ||
    request.destination?.methodId !== request.methodId || request.destination.currency !== 'USD' ||
    typeof request.destination.id !== 'string' || typeof request.destination.label !== 'string' || typeof request.methodLabel !== 'string' ||
    !Number.isFinite(Date.parse(request.createdAt)) || request.history?.[0]?.status !== 'pending_review' ||
    request.history.at(-1)?.status !== request.status) throw new Error('Invalid withdrawal record.')
  const { requested, debit, payout, providerFee, brokerageFee } = request.amounts
  if (![requested, debit, payout, providerFee, brokerageFee].every((amount) => amount && validMoney(amount)) ||
    requested.minor <= 0 || debit.minor < requested.minor || payout.minor <= 0 || payout.minor > requested.minor ||
    BigInt(debit.minor) - BigInt(payout.minor) !== BigInt(providerFee!.minor) + BigInt(brokerageFee!.minor))
    throw new Error('Invalid withdrawal amounts.')
  for (const [index, event] of request.history.entries()) {
    if (!Object.hasOwn(withdrawalLabels, event.status) || !Number.isFinite(Date.parse(event.at)) || !event.actorId)
      throw new Error('Invalid withdrawal history.')
    if (index > 0) assertWithdrawalTransition(request.history[index - 1].status, event.status)
  }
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
    const empty = (): FinancialRecord => ({ version: 1, ownerId: owner, deposits: [], withdrawals: [], transfers: [], movements: [] })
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
    // Older records already use this key and schema. The new collection is additive.
    if (record.withdrawals === undefined) record.withdrawals = []
    if (record.transfers === undefined) record.transfers = []
    if (!Array.isArray(record.transfers)) throw new Error('Invalid transfer collection.')
    if (!Array.isArray(record.withdrawals)) throw new Error('Invalid withdrawal collection.')
    const ids = new Set<string>(), keys = new Set<string>()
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
    for (const request of record.withdrawals) {
      validateWithdrawalRecord(request, owner)
      if (ids.has(request.id)) throw new Error('Duplicate transaction.')
      ids.add(request.id)
    }
    for (const t of record.transfers) {
      const q = t.quote
      if (t.ownerId !== owner || !uuid.test(t.idempotencyKey) || t.id !== 'tr-' + t.idempotencyKey ||
        ids.has(t.id) || !t.sourceId || !t.destinationId || t.sourceId === t.destinationId ||
        !Number.isFinite(Date.parse(t.createdAt)) || !Array.isArray(t.history) || t.history[0]?.status !== 'pending' ||
        t.history.at(-1)?.status !== t.status || !Object.hasOwn(transferLabels, t.status) ||
        !q || ![q.requested, q.fee, q.debit, q.credit, q.sourceAfter, q.destinationAfter, q.availableAfter].every((m) => m && validMoney(m)) ||
        q.requested.minor <= 0 || q.credit.minor !== q.requested.minor ||
        BigInt(q.debit.minor) !== BigInt(q.credit.minor) + BigInt(q.fee.minor)) throw new Error('Invalid transfer record.')
      for (const [i, event] of t.history.entries()) {
        if (!Object.hasOwn(transferLabels, event.status) || !Number.isFinite(Date.parse(event.at))) throw new Error('Invalid transfer history.')
        if (i) assertTransferTransition(t.history[i - 1].status, event.status)
      }
      ids.add(t.id)
    }
    const movementIds = new Set<string>()
    for (const m of record.movements) {
      const deposit = record.deposits.find((item) => item.id === m.transactionId)
      const withdrawal = record.withdrawals.find((item) => item.id === m.transactionId)
      const transfer = record.transfers.find((item) => item.id === m.transactionId)
      let expectedId: string, accountId: string, expected: number
      if (deposit?.status === 'completed' && deposit.amounts.credited) {
        expectedId = 'credit-' + deposit.id; accountId = deposit.accountId; expected = deposit.amounts.credited.minor
      } else if (withdrawal?.status === 'completed') {
        expectedId = 'debit-' + withdrawal.id; accountId = withdrawal.accountId; expected = -withdrawal.amounts.debit.minor
      } else if (transfer?.status === 'completed' && m.id === 'fee-' + transfer.id && transfer.quote.fee.minor > 0) {
        expectedId = m.id; accountId = 'simulation-transfer-fees'; expected = transfer.quote.fee.minor
      } else if (transfer?.status === 'completed' && m.id === 'debit-' + transfer.id) {
        expectedId = m.id; accountId = transfer.sourceId; expected = -transfer.quote.debit.minor
      } else if (transfer?.status === 'completed') {
        expectedId = 'credit-' + transfer.id; accountId = transfer.destinationId; expected = transfer.quote.credit.minor
      } else throw new Error('Invalid balance movement.')
      if (m.id !== expectedId || movementIds.has(m.id) || m.accountId !== accountId ||
        m.amount?.minor !== expected || m.amount.currency !== 'USD' || !Number.isFinite(Date.parse(m.at))) throw new Error('Invalid balance movement.')
      movementIds.add(m.id)
    }
    for (const item of record.deposits.filter((d) => d.status === 'completed'))
      if (!movementIds.has('credit-' + item.id)) throw new Error('Missing balance movement.')
    for (const item of record.withdrawals.filter((d) => d.status === 'completed'))
      if (!movementIds.has('debit-' + item.id)) throw new Error('Missing balance movement.')
    for (const item of record.transfers.filter((d) => d.status === 'completed'))
      if (!movementIds.has('debit-' + item.id) || !movementIds.has('credit-' + item.id) ||
        (item.quote.fee.minor > 0 && !movementIds.has('fee-' + item.id))) throw new Error('Incomplete transfer movements.')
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
  submitWithdrawal(owner: string, draft: WithdrawalDraft, key: string, create: (record: FinancialRecord, at: string) => WithdrawalRequest) {
    if (!uuid.test(key)) throw new Error('Invalid withdrawal reference.')
    return this.update(owner, (record) => {
      const existing = record.withdrawals.find((item) => item.idempotencyKey === key)
      if (existing) {
        if (existing.accountId !== draft.accountId || existing.methodId !== draft.methodId ||
          existing.destination.id !== draft.destinationId || existing.amounts.requested.minor !== parseAmount(draft.amount))
          throw new Error('Reference already used.')
        return { record, result: existing }
      }
      const request = create(record, new Date().toISOString())
      validateWithdrawalRecord(request, owner)
      return { record: { ...record, withdrawals: [...record.withdrawals, request] }, result: request }
    })
  }
  private transferMovements(request: InternalTransfer, at: string): BalanceMovement[] {
    return [
      { id: 'debit-' + request.id, transactionId: request.id, accountId: request.sourceId, amount: { ...request.quote.debit, minor: -request.quote.debit.minor }, at },
      { id: 'credit-' + request.id, transactionId: request.id, accountId: request.destinationId, amount: request.quote.credit, at },
      ...(request.quote.fee.minor > 0 ? [{ id: 'fee-' + request.id, transactionId: request.id, accountId: 'simulation-transfer-fees', amount: request.quote.fee, at }] : []),
    ]
  }
  submitTransfer(owner: string, draft: TransferDraft, key: string, create: (record: FinancialRecord, at: string) => InternalTransfer) {
    if (!uuid.test(key)) throw new Error('Invalid transfer reference.')
    return this.update(owner, (record) => {
      const existing = record.transfers.find((item) => item.idempotencyKey === key)
      if (existing) {
        if (existing.sourceId !== draft.sourceId || existing.destinationId !== draft.destinationId ||
          existing.quote.requested.minor !== parseAmount(draft.amount)) throw new Error('Reference already used.')
        return { record, result: existing }
      }
      const at = new Date().toISOString()
      const request = create(record, at)
      const movements = request.status === 'completed' ? [...record.movements, ...this.transferMovements(request, at)] : record.movements
      return { record: { ...record, transfers: [...record.transfers, request], movements }, result: request }
    })
  }
  transitionTransfer(owner: string, id: string, status: TransferStatus, authorize: { id: string; permissions: readonly string[] },
    revalidate: (record: FinancialRecord, request: InternalTransfer) => InternalTransfer['quote']) {
    if (!authorize.id || authorize.id === owner || !authorize.permissions.includes('finance:simulate-transfer')) throw new Error('Authorized processor required.')
    return this.update(owner, (record) => {
      const current = record.transfers.find((t) => t.id === id)
      if (!current) throw new Error('Transfer unavailable.')
      if (current.status === status) return { record, result: current }
      assertTransferTransition(current.status, status)
      const quote = status === 'completed' ? revalidate(record, current) : current.quote
      const at = new Date().toISOString()
      const next = { ...current, quote, status, history: [...current.history, { status, at }] }
      return { record: { ...record, transfers: record.transfers.map((t) => t.id === id ? next : t),
        movements: status === 'completed' ? [...record.movements, ...this.transferMovements(next, at)] : record.movements }, result: next }
    })
  }
  private updateWithdrawal(owner: string, id: string, nextEvent: (request: WithdrawalRequest) => WithdrawalEvent) {
    return this.update(owner, (record) => {
      const current = record.withdrawals.find((item) => item.id === id)
      if (!current) throw new Error('Withdrawal unavailable.')
      const event = nextEvent(current)
      if (event.status === current.status) return { record, result: current }
      assertWithdrawalTransition(current.status, event.status)
      const next = { ...current, status: event.status, history: [...current.history, event] }
      const movements = event.status === 'completed'
        ? [...record.movements, { id: 'debit-' + id, transactionId: id, accountId: current.accountId,
          amount: { ...current.amounts.debit, minor: -current.amounts.debit.minor }, at: event.at }]
        : record.movements
      return { record: { ...record, withdrawals: record.withdrawals.map((item) => item.id === id ? next : item), movements }, result: next }
    })
  }
  cancelWithdrawal(owner: string, id: string, signal: AbortSignal) {
    return this.updateWithdrawal(owner, id, (request) => {
      signal.throwIfAborted()
      if (request.status !== 'cancelled' && !canCancelWithdrawal(request.status)) throw new Error('This withdrawal can no longer be cancelled.')
      return { status: 'cancelled', actorId: owner, at: new Date().toISOString() }
    })
  }
  withdrawalReviewQueue(reviewer: WithdrawalReviewer, owner: string) {
    authorizeWithdrawalActor(reviewer, owner, 'finance:review-withdrawal')
    return this.read(owner).withdrawals.filter((item) => item.status === 'pending_review' || item.status === 'information_required')
  }
  reviewWithdrawal(reviewer: WithdrawalReviewer, owner: string, id: string, decision: WithdrawalReviewDecision) {
    authorizeWithdrawalActor(reviewer, owner, 'finance:review-withdrawal')
    if (!['approved', 'rejected', 'information_required', 'pending_review'].includes(decision.status)) throw new Error('Invalid review decision.')
    return this.updateWithdrawal(owner, id, () => ({ ...decision, actorId: reviewer.id, at: new Date().toISOString() }))
  }
  recordPayout(executor: WithdrawalReviewer, owner: string, id: string, outcome: PayoutOutcome) {
    authorizeWithdrawalActor(executor, owner, 'finance:execute-payout')
    if (!['processing', 'completed', 'failed', 'reconciliation_required'].includes(outcome.status) ||
      !/^[a-z0-9_-]{1,100}$/i.test(outcome.attemptId)) throw new Error('Invalid payout outcome.')
    if (outcome.status === 'failed' && outcome.confirmedUnpaid !== true) throw new Error('An uncertain payout requires reconciliation.')
    return this.updateWithdrawal(owner, id, (request) => {
      const attempt = request.history.find((event) => event.attemptId)?.attemptId
      if (attempt && attempt !== outcome.attemptId) throw new Error('A different payout attempt already exists.')
      return { status: outcome.status, attemptId: outcome.attemptId, reason: outcome.reason, actorId: executor.id, at: new Date().toISOString() }
    })
  }
  applyBalances(owner: string, accounts: readonly TradingAccount[], record = this.read(owner)): TradingAccount[] {
    return accounts.map((account) => {
      if (account.kind !== 'live') return account
      const delta = record.movements.filter((m) => m.accountId === account.id)
        .reduce((sum, m) => sum + BigInt(m.amount.minor), 0n)
      if (!delta) return account
      const balance = Number(BigInt(account.balance.minor) + delta), equity = Number(BigInt(account.equity.minor) + delta)
      if (![balance, equity].every(Number.isSafeInteger)) throw new Error('Balance exceeds the supported range.')
      const marginLevelBasisPoints = account.usedMargin.minor > 0
        ? Number(BigInt(equity) * 10000n / BigInt(account.usedMargin.minor)) : undefined
      return { ...account, balance: { ...account.balance, minor: balance }, equity: { ...account.equity, minor: equity },
        marginLevelBasisPoints }
    })
  }
}
export const mockFinancialRepository = new MockFinancialRepository(browserMockStorage,
  () => window.dispatchEvent(new Event(financialStoreEvent)))
