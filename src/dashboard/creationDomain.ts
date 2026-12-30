import type { Money, Timestamp } from './domain'

export type AccountKind = 'live' | 'demo'
export type CreationEligibility = 'eligible' | 'verification_required' | 'verification_pending' | 'restricted'
export interface CreationAccountType {
  id: string
  title: string
  minimumLiveDeposit: Money
  maxLeverage: string
  currency: 'USD'
  artwork: string
  badgeLabel?: string
  featured: boolean
}
export interface CreationOptions {
  types: readonly CreationAccountType[]
  platforms: readonly { id: 'MT5' | 'WebTrader'; available: boolean }[]
  demoBalances: readonly Money[]
  demoLeverages: readonly string[]
}
// A request describes preferences. Live approval and provisioning remain asynchronous.
export interface CreationDraft {
  kind: AccountKind
  typeId: string
  platform: 'MT5' | 'WebTrader'
  currency: 'USD'
  leverage: string
  virtualBalanceMinor: number | null
}
export interface AccountCreationRequest {
  id: string
  idempotencyKey: string
  ownerId: string
  configuration: CreationDraft
  status: 'pending' | 'completed'
  createdAt: Timestamp
}
export interface AccountCreationResult {
  request: AccountCreationRequest
  accountId: string | null
}
export type CreationErrors = Partial<Record<keyof CreationDraft | 'eligibility' | 'request', string>>
export interface AccountCreationService {
  requests(userId: string, signal: AbortSignal): Promise<readonly AccountCreationRequest[]>
  options(signal: AbortSignal): Promise<CreationOptions>
  eligibility(userId: string, signal: AbortSignal): Promise<CreationEligibility>
  validate(draft: CreationDraft, eligibility: CreationEligibility, options: CreationOptions): CreationErrors
  submit(userId: string, draft: CreationDraft, idempotencyKey: string, signal: AbortSignal): Promise<AccountCreationResult>
  request(userId: string, requestId: string, signal: AbortSignal): Promise<AccountCreationResult | null>
}
