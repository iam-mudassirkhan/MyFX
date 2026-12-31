import type { Money, Timestamp, TradingAccount } from './domain'

export type TransactionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'rejected' | 'cancelled' | 'expired'
export type PaymentMethodId = 'bank' | 'card' | 'wallet' | 'digital'
export interface PaymentMethod {
  id: PaymentMethodId
  label: string
  available: boolean
  currencies: readonly Money['currency'][]
  minimum?: number
  maximum?: number
  fees?: { providerMinor: number; brokerageMinor: number }
  description: string
}
export interface DepositOptions {
  methods: readonly PaymentMethod[]
  quickAmounts: readonly number[]
  minimum: number
  maximum: number
}
export interface DepositDraft { accountId: string; methodId: PaymentMethodId; amount: string }
export interface DepositEligibility {
  account: TradingAccount
  state: 'eligible' | 'verification_required' | 'verification_pending' | 'provisioning' | 'restricted' | 'demo'
  reason: string
}
export interface DepositAmounts {
  requested: Money
  providerFee: Money | null
  brokerageFee: Money | null
  payable: Money | null
  credited: Money | null
}
export interface TransactionHistoryEntry { status: TransactionStatus; at: Timestamp }
export interface DepositRequest {
  id: string
  ownerId: string
  idempotencyKey: string
  accountId: string
  methodId: PaymentMethodId
  amounts: DepositAmounts
  status: TransactionStatus
  createdAt: Timestamp
  history: TransactionHistoryEntry[]
}
export interface BalanceMovement {
  id: string
  transactionId: string
  accountId: string
  amount: Money
  at: Timestamp
}
export interface PaymentAttempt { id: string; transactionId: string; providerReference?: string }
export interface FinancialReview { reviewerId: string; transactionId: string; status: TransactionStatus }
export interface DepositService {
  list(ownerId: string, signal: AbortSignal): Promise<readonly DepositRequest[]>
  options(signal: AbortSignal): Promise<DepositOptions>
  accounts(ownerId: string, signal: AbortSignal): Promise<readonly DepositEligibility[]>
  quote(draft: DepositDraft, options: DepositOptions): DepositAmounts
  submit(ownerId: string, draft: DepositDraft, key: string, signal: AbortSignal): Promise<DepositRequest>
  detail(ownerId: string, id: string, signal: AbortSignal): Promise<DepositRequest | null>
  forAccount(ownerId: string, accountId: string, signal: AbortSignal): Promise<readonly DepositRequest[]>
}
