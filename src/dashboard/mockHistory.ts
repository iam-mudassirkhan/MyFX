import type { FinancialTransaction, TradingAccount } from './domain'
import type { MockFinancialRepository } from './mockFinancialRepository'
import type { HistoryPage, HistoryService, HistoryStatus, HistoryTransaction } from './transactionDomain'
import { depositOptions } from './depositConfig'
import { transferLabels } from './transferConfig'

export const historyStatuses: readonly HistoryStatus[] = [
  'pending', 'pending_review', 'information_required', 'approved', 'processing', 'reconciliation_required',
  'completed', 'failed', 'rejected', 'cancelled', 'expired',
]
export const historyStatusLabel = (status: HistoryStatus) => status === 'pending_review' ? 'Pending Review'
  : status === 'information_required' ? 'Additional Information Required'
  : status in transferLabels ? transferLabels[status as keyof typeof transferLabels] : status[0].toUpperCase() + status.slice(1)
const usd = (minor: number) => ({ minor, currency: 'USD' as const })
function dateBoundary(value: string | undefined, end: boolean) {
  if (!value) return end ? Infinity : -Infinity
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid date range.')
  const at = Date.parse(value + 'T00:00:00.000Z')
  if (!Number.isFinite(at) || new Date(at).toISOString().slice(0, 10) !== value) throw new Error('Invalid date range.')
  return end ? at + 86400000 - 1 : at
}
export function createMockHistory(repository: MockFinancialRepository, authorize: (owner: string) => boolean,
  baseAccounts: (owner: string) => readonly TradingAccount[], legacy: readonly FinancialTransaction[]): HistoryService {
  function check(owner: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!authorize(owner)) throw new Error('Transaction history unavailable.')
  }
  function entries(owner: string): HistoryTransaction[] {
    const accounts = baseAccounts(owner)
    const reference = (id: string) => accounts.find((a) => a.id === id)?.reference ?? 'Unavailable'
    const owned = (id: string) => accounts.some((a) => a.id === id)
    const record = repository.read(owner)
    return [
      ...legacy.filter((t) => owned(t.accountId)).map((t): HistoryTransaction => ({
        id: t.id, type: t.type, accountId: t.accountId, accountReference: reference(t.accountId),
        method: 'Historical sample', amount: t.amount, requested: usd(Math.abs(t.amount.minor)), fee: null,
        status: t.status, createdAt: t.at, updatedAt: t.at, history: [{ status: t.status, at: t.at }], legacy: true,
      })),
      ...record.deposits.filter((d) => owned(d.accountId)).map((d): HistoryTransaction => ({
        id: d.id, type: 'deposit', accountId: d.accountId, accountReference: reference(d.accountId),
        method: depositOptions.methods.find((m) => m.id === d.methodId)?.label ?? d.methodId,
        amount: d.amounts.credited ?? d.amounts.requested, requested: d.amounts.requested,
        fee: d.amounts.providerFee && d.amounts.brokerageFee ? usd(d.amounts.providerFee.minor + d.amounts.brokerageFee.minor) : null,
        status: d.status, createdAt: d.createdAt, updatedAt: d.history.at(-1)!.at, history: d.history,
        detailPath: '/client/funds/deposit/' + d.id,
      })),
      ...record.withdrawals.filter((w) => owned(w.accountId)).map((w): HistoryTransaction => ({
        id: w.id, type: 'withdrawal', accountId: w.accountId, accountReference: reference(w.accountId),
        method: w.methodLabel, amount: usd(-w.amounts.debit.minor), requested: w.amounts.requested,
        fee: usd(w.amounts.providerFee!.minor + w.amounts.brokerageFee!.minor), destinationLabel: w.destination.label,
        status: w.status, createdAt: w.createdAt, updatedAt: w.history.at(-1)!.at, history: w.history,
        detailPath: '/client/funds/withdraw/' + w.id,
      })),
      ...record.transfers.filter((t) => owned(t.sourceId) && owned(t.destinationId)).map((t): HistoryTransaction => ({
        id: t.id, type: 'transfer', accountId: t.sourceId, destinationId: t.destinationId,
        accountReference: reference(t.sourceId), destinationReference: reference(t.destinationId),
        method: 'Internal transfer', amount: t.quote.requested, requested: t.quote.requested, fee: t.quote.fee,
        status: t.status, createdAt: t.createdAt, updatedAt: t.history.at(-1)!.at, history: t.history,
        detailPath: '/client/funds/transfer/' + t.id,
      })),
    ]
  }
  return {
    async list(owner, query, signal): Promise<HistoryPage> {
      check(owner, signal)
      const from = dateBoundary(query.from, false), to = dateBoundary(query.to, true)
      if (from > to) throw new Error('Start date must precede end date.')
      if (query.accountId && !baseAccounts(owner).some((a) => a.id === query.accountId)) throw new Error('Account unavailable.')
      const search = query.search?.trim().toLowerCase() ?? ''
      const scoped = entries(owner).filter((t) => Date.parse(t.createdAt) >= from && Date.parse(t.createdAt) <= to &&
        (!query.accountId || t.accountId === query.accountId || t.destinationId === query.accountId))
      const summary = { currency: 'USD' as const, deposits: 0, withdrawals: 0, transfers: 0, pending: 0 }
      for (const t of scoped) {
        if (t.status === 'completed') {
          if (t.type === 'deposit') summary.deposits += Math.abs(t.amount.minor)
          if (t.type === 'withdrawal') summary.withdrawals += Math.abs(t.amount.minor)
          if (t.type === 'transfer') summary.transfers += Math.abs(t.amount.minor)
        } else if (['pending', 'pending_review', 'information_required', 'approved', 'processing', 'reconciliation_required'].includes(t.status)) summary.pending++
      }
      const filtered = scoped.filter((t) => (!query.type || query.type === 'all' || t.type === query.type) &&
        (!query.status || query.status === 'all' || t.status === query.status) &&
        [t.id, t.accountReference, t.destinationReference ?? '', t.type, t.method].some((s) => s.toLowerCase().includes(search)))
      filtered.sort((a, b) => (query.sort === 'amount' ? Math.abs(b.amount.minor) - Math.abs(a.amount.minor)
        : query.sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)) || a.id.localeCompare(b.id))
      if (query.cursor && !/^\d{1,9}$/.test(query.cursor)) throw new Error('Invalid page cursor.')
      const offset = Number(query.cursor ?? 0)
      const limit = Math.max(1, Math.min(100, Math.trunc(query.limit ?? 20) || 20))
      return { items: filtered.slice(offset, offset + limit), total: filtered.length, summary,
        nextCursor: offset + limit < filtered.length ? String(offset + limit) : undefined }
    },
    async detail(owner, id, signal) {
      check(owner, signal)
      return entries(owner).find((t) => t.id === id) ?? null
    },
  }
}
