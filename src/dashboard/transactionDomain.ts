import type { Money, Timestamp } from './domain'
import type { TransactionStatus } from './financialDomain'
import type { WithdrawalStatus } from './withdrawalDomain'
import type { TransferStatus } from './transferDomain'

export type HistoryType = 'deposit' | 'withdrawal' | 'transfer'
export type HistoryStatus = TransactionStatus | WithdrawalStatus | TransferStatus
export interface HistoryEntry { status: HistoryStatus; at: Timestamp }
export interface HistoryTransaction {
  id: string
  type: HistoryType
  accountId: string
  destinationId?: string
  accountReference: string
  destinationReference?: string
  method: string
  amount: Money
  requested: Money
  fee: Money | null
  status: HistoryStatus
  createdAt: Timestamp
  updatedAt: Timestamp
  history: HistoryEntry[]
  detailPath?: string
  destinationLabel?: string
  legacy?: boolean
}
export interface HistoryQuery {
  search?: string
  type?: HistoryType | 'all'
  status?: HistoryStatus | 'all'
  accountId?: string
  from?: string
  to?: string
  sort?: 'newest' | 'oldest' | 'amount'
  cursor?: string
  limit?: number
}
export interface HistorySummary {
  currency: Money['currency']
  deposits: number
  withdrawals: number
  transfers: number
  pending: number
}
export interface HistoryPage {
  items: readonly HistoryTransaction[]
  total: number
  nextCursor?: string
  summary: HistorySummary
}
export interface HistoryService {
  list(owner: string, query: HistoryQuery, signal: AbortSignal): Promise<HistoryPage>
  detail(owner: string, id: string, signal: AbortSignal): Promise<HistoryTransaction | null>
}
