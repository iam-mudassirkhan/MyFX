import type { Money, Page } from '../domain'
import type { HistoryTransaction } from '../transactionDomain'
import type { PolicyPreview } from './policy'

export interface Period { from: string; to: string }
export interface Trend { value: Money; change: number | null }
export interface DirectoryEntry { id: string; name: string; type: string; joined: string | null; href?: string; status?: string }
export type Health = 'Operational' | 'Degraded' | 'Maintenance' | 'Unavailable' | 'Unknown' | 'Not connected'
export interface Result { id: string; label: string; detail: string; href?: string; module: 'users' | 'accounts' | 'transactions' | 'kyc' | 'approvals' | 'deposits' | 'withdrawals' }
export interface Overview {
  clients: number
  active: number
  deposits: Trend
  withdrawals: Trend
  fundingAvailable: boolean
  volume: Trend
  sessions: readonly { at: string; value: number }[]
  users: Page<DirectoryEntry>
  recent: Page<Pick<HistoryTransaction, 'id' | 'type' | 'amount' | 'createdAt' | 'status'> & { user: string }>
  approvals: Result[]
  approvalSummary: {pending:number;approved:number;rejected:number;followup:number;sourcePending:number} | null
  reserved: Money
  health: { label: string; status: Health }[]
  uptime: string
  policy: PolicyPreview
}
export interface PlatformService {
  overview(period: Period, signal: AbortSignal): Promise<Overview>
  notifications(signal: AbortSignal): Promise<Page<Result>>
  search(query: string, signal: AbortSignal): Promise<Page<Result>>
}
