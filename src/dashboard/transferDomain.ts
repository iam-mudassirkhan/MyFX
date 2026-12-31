import type { Money, Timestamp, TradingAccount } from './domain'
import type { FundAvailability, WithdrawalPositionState } from './withdrawalDomain'

export type TransferStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'rejected' | 'cancelled' | 'reconciliation_required'
export interface TransferDraft { sourceId: string; destinationId: string; amount: string }
export interface TransferOptions { minimum: number; maximum: number; feeMinor: number | null; quickAmounts: readonly number[] }
export interface TransferAccount {
  account: TradingAccount
  funds: FundAvailability
  positions: WithdrawalPositionState
  sourceAllowed: boolean
  destinationAllowed: boolean
  reason: string
}
export interface TransferQuote {
  requested: Money
  fee: Money
  debit: Money
  credit: Money
  sourceAfter: Money
  destinationAfter: Money
  availableAfter: Money
}
export interface TransferEvent { status: TransferStatus; at: Timestamp }
export interface InternalTransfer {
  id: string
  ownerId: string
  idempotencyKey: string
  sourceId: string
  destinationId: string
  quote: TransferQuote
  status: TransferStatus
  createdAt: Timestamp
  history: TransferEvent[]
}
export interface TransferService {
  list(owner:string,signal:AbortSignal):Promise<readonly InternalTransfer[]>
  options(signal: AbortSignal): Promise<TransferOptions>
  accounts(owner: string, signal: AbortSignal): Promise<readonly TransferAccount[]>
  quote(draft: TransferDraft, accounts: readonly TransferAccount[], options: TransferOptions): TransferQuote
  submit(owner: string, draft: TransferDraft, key: string, signal: AbortSignal): Promise<InternalTransfer>
  detail(owner: string, id: string, signal: AbortSignal): Promise<InternalTransfer | null>
}
