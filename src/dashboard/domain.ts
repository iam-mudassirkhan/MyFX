import type { Role } from './routes'
import type { AccountCreationService } from './creationDomain'
import type { VerificationService } from './kycDomain'
import type { DepositService, TransactionStatus } from './financialDomain'

import type { TransferService, TransferStatus } from './transferDomain'
import type { HistoryService } from './transactionDomain'
import type { WithdrawalService, WithdrawalStatus } from './withdrawalDomain'

export type Permission = 'client:overview' | 'client:accounts' | 'client:kyc' | 'client:funds' | 'platform:view' | 'clients:view'
  | 'system-settings:view' | 'system-settings:edit' | 'system-settings:history:view'
  | 'activity:view' | 'activity:details:view' | 'activity:export'
  | 'notifications:view' | 'notifications:details:view' | 'notifications:manage-read-state'
  | 'cms:view' | 'cms:edit' | 'cms:review' | 'cms:publish' | 'cms:history:view'
  | 'reports:view' | 'reports:generate' | 'reports:export' | 'reports:history:view'
  | 'partners:view' | 'partners:review' | 'partners:notes:create' | 'partners:history:view'
  | 'promotions:view' | 'promotions:create' | 'promotions:edit' | 'promotions:manage-status' | 'promotions:participations:view' | 'promotions:history:view'
  | 'deposits:view' | 'deposits:review' | 'deposits:history:view'
  | 'withdrawals:view' | 'withdrawals:review' | 'withdrawals:history:view'
  | 'financial-oversight:view' | 'financial-oversight:history:view' | 'financial-oversight:export'
  | 'kyc:view' | 'kyc:review' | 'kyc:history:view'
  | 'trading-accounts:view' | 'trading-accounts:history:view' | 'trading-accounts:review' | 'trading-accounts:notes:create'
  | 'roles:view' | 'roles:create' | 'roles:edit' | 'roles:assign' | 'roles:manage-status' | 'roles:history:view'
  | 'approvals:view' | 'approvals:review' | 'approvals:rules:view' | 'approvals:rules:configure' | 'approvals:history:view'
  | 'sales-team:view' | 'sales-team:invite' | 'sales-team:edit' | 'sales-team:manage-status' | 'sales-team:assign' | 'sales-team:history:view'
  | 'admins:view' | 'admins:invite' | 'admins:edit' | 'admins:manage-status' | 'admins:assign-role' | 'admins:history:view'
  | 'clients:manage-status' | 'clients:notes:view' | 'clients:notes:create' | 'clients:assign' | 'clients:history:view' | 'clients:export'
export type Money = Readonly<{ minor: number; currency: 'USD' }>
export type Timestamp = string

export interface UserProfile {
  id: string
  name: string
  initials: string
  clientReference?: string
  language: 'en'
}
export interface PortalSession {
  kind: 'demo'
  role: Role
  user: UserProfile
  permissions: readonly Permission[]
}
export interface TradingAccount {
  id: string
  reference: string
  name: string
  kind: 'live' | 'demo'
  platform: 'MT5' | 'WebTrader'
  balance: Money
  equity: Money
  usedMargin: Money
  leverage: string
  status: 'active' | 'pending' | 'inactive' | 'restricted'
  createdAt?: Timestamp
  marginLevelBasisPoints?: number
}
export interface AccountSummary {
  balance: Money
  equity: Money
  freeMargin: Money
  floatingProfit: Money
  returnBasisPoints: number
}
export const performanceRanges = ['1D', '1W', '1M', '3M', '6M', '1Y'] as const
export type PerformanceRange = typeof performanceRanges[number]
export interface PerformancePoint {
  at: Timestamp
  equity: Money
}
export interface FinancialTransaction {
  id: string
  accountId: string
  type: 'deposit' | 'withdrawal' | 'transfer'
  amount: Money
  at: Timestamp
  status: TransactionStatus | WithdrawalStatus | TransferStatus
  reference?: string
  detailPath?: string
}
export interface PortalNotification {
  id: string
  title: string
  description: string
  at: Timestamp
  read: boolean
  href?: string
  linkLabel?: string
}
export interface SupportTicket {
  id: string
  userId: string
  subject: string
  status: 'open' | 'resolved'
}
export interface PartnerProfile {
  userId: string
  referralCode: string
  status: 'pending' | 'active' | 'inactive'
}
export interface ApprovalRequest {
  id: string
  userId: string
  kind: 'withdrawal' | 'kyc' | 'account' | 'permission'
  referenceId: string
  status: 'pending' | 'approved' | 'rejected'
}

export interface Page<T> {
  items: readonly T[]
  nextCursor?: string
}
export interface AuthenticationService {
  signIn(email: string, password: string, signal: AbortSignal): Promise<PortalSession>
  restore(): Promise<PortalSession | null>
  signOut(): Promise<void>
}
export interface DashboardService {
  summary(userId: string, signal: AbortSignal): Promise<AccountSummary>
  performance(userId: string, range: PerformanceRange, signal: AbortSignal): Promise<readonly PerformancePoint[]>
  notifications(userId: string, signal: AbortSignal): Promise<Page<PortalNotification>>
}
export interface TradingAccountService {
  creation: AccountCreationService
  list(userId: string, signal: AbortSignal): Promise<Page<TradingAccount>>
  detail(userId: string, accountId: string, signal: AbortSignal): Promise<TradingAccount | null>
  summary(userId: string, kind: TradingAccount['kind'], signal: AbortSignal): Promise<AccountSummary>
  performance(userId: string, accountId: string, range: PerformanceRange, signal: AbortSignal): Promise<readonly PerformancePoint[] | null>
}
export interface TransactionService {
  recent(userId: string, signal: AbortSignal): Promise<Page<FinancialTransaction>>
}
export interface PortalServices {
  financialEvidence: { movements(owner:string,signal:AbortSignal):Promise<readonly import('./financialDomain').BalanceMovement[]> }
  workspace: import('./clientWorkspace/model').ClientWorkspaceService
  notifications: import("./notifications/model").NotificationService
  promotions: import('./promotions/model').PromotionService
  reports: import('./reports/model').ReportService
  partner: import('./partner/model').PartnerService
  deposits: DepositService
  withdrawals: WithdrawalService
  transfers: TransferService
  history: HistoryService
  verification: VerificationService
  dashboard: DashboardService
  accounts: TradingAccountService
  transactions: TransactionService
}
