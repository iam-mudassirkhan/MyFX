import type { Money, Timestamp, TradingAccount } from './domain'
import type { DepositEligibility, PaymentMethod } from './financialDomain'

export type WithdrawalPositionState = 'clear' | 'open' | 'unknown'
export type WithdrawalMethodId = 'bank' | 'wallet' | 'digital'
export type WithdrawalStatus = 'pending_review' | 'information_required' | 'approved' | 'processing' | 'reconciliation_required' | 'completed' | 'rejected' | 'failed' | 'cancelled'
export interface PayoutDestination {
  id: string
  methodId: WithdrawalMethodId
  currency: Money['currency']
  label: string
}
export interface WithdrawalMethod extends Omit<PaymentMethod, 'id' | 'fees'> {
  id: WithdrawalMethodId
  fees?: { providerMinor: number; brokerageMinor: number; treatment: 'on_top' | 'from_payout' }
}
export interface WithdrawalOptions {
  methods: readonly WithdrawalMethod[]
  destinations: readonly PayoutDestination[]
  minimum: number
  maximum: number
}
export interface WithdrawalDraft {
  accountId: string
  methodId: WithdrawalMethodId
  destinationId: string
  amount: string
}
export interface WithdrawalAmounts {
  requested: Money
  providerFee: Money | null
  brokerageFee: Money | null
  debit: Money | null
  payout: Money | null
}
export interface FundAvailability {
  reserved: Money
  available: Money
  freeMargin: Money
  floatingProfit: Money
}
export interface FundReservation {
  transactionId: string
  accountId: string
  amount: Money
  state: 'held' | 'released' | 'consumed'
}
export interface WithdrawalEligibility extends Omit<DepositEligibility, 'state'> {
  account: TradingAccount
  state: DepositEligibility['state'] | 'margin_restricted' | 'insufficient_funds'
  funds: FundAvailability
}
export interface WithdrawalEvent {
  status: WithdrawalStatus
  at: Timestamp
  actorId: string
  reason?: string
  attemptId?: string
}
export interface WithdrawalRequest {
  id: string
  ownerId: string
  idempotencyKey: string
  accountId: string
  methodId: WithdrawalMethodId
  methodLabel: string
  destination: PayoutDestination
  amounts: WithdrawalAmounts & { debit: Money; payout: Money }
  status: WithdrawalStatus
  createdAt: Timestamp
  history: WithdrawalEvent[]
}
export interface WithdrawalService {
  list(owner: string, signal: AbortSignal): Promise<readonly WithdrawalRequest[]>
  options(signal: AbortSignal): Promise<WithdrawalOptions>
  accounts(owner: string, signal: AbortSignal): Promise<readonly WithdrawalEligibility[]>
  quote(draft: WithdrawalDraft, account: WithdrawalEligibility, options: WithdrawalOptions): WithdrawalAmounts
  submit(owner: string, draft: WithdrawalDraft, key: string, signal: AbortSignal): Promise<WithdrawalRequest>
  detail(owner: string, id: string, signal: AbortSignal): Promise<WithdrawalRequest | null>
  cancel(owner: string, id: string, signal: AbortSignal): Promise<WithdrawalRequest>
  forAccount(owner: string, accountId: string, signal: AbortSignal): Promise<readonly WithdrawalRequest[]>
}
export interface WithdrawalReviewer {
  id: string
  permissions: readonly string[]
}
export interface WithdrawalReviewDecision {
  status: 'approved' | 'rejected' | 'information_required' | 'pending_review'
  reason?: string
}
export interface WithdrawalReviewService {
  queue(reviewer: WithdrawalReviewer, owner: string): Promise<readonly WithdrawalRequest[]>
  decide(reviewer: WithdrawalReviewer, owner: string, id: string, decision: WithdrawalReviewDecision): Promise<WithdrawalRequest>
}
export interface PayoutOutcome {
  status: 'processing' | 'completed' | 'failed' | 'reconciliation_required'
  attemptId: string
  // Failure releases funds only on affirmative confirmation that nothing was paid.
  confirmedUnpaid?: true
  reason?: string
}
export interface WithdrawalPayoutService {
  record(executor: WithdrawalReviewer, owner: string, id: string, outcome: PayoutOutcome): Promise<WithdrawalRequest>
}
