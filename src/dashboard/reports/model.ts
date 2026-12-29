import type { HistoryStatus } from '../transactionDomain'

export const financialStatuses: readonly string[] = [
  'completed',
  'pending',
  'pending_review',
  'information_required',
  'approved',
  'processing',
  'reconciliation_required',
  'rejected',
  'failed',
  'cancelled',
  'expired',
] satisfies readonly HistoryStatus[]

export const reportTypes = [
  'account-statement',
  'transactions',
  'deposits',
  'withdrawals',
  'transfers',
  'trading-performance',
  'commissions',
  'referrals',
  'sub-affiliates',
] as const
export type ReportType = (typeof reportTypes)[number]
export const demoNotice = 'DEMO — SIMULATED DATA — NOT AN OFFICIAL FINANCIAL STATEMENT'
export const reportTitles: Record<ReportType, string> = {
  'account-statement': 'Account Statement',
  transactions: 'Financial Transaction Report',
  deposits: 'Deposit Report',
  withdrawals: 'Withdrawal Report',
  transfers: 'Internal Transfer Report',
  'trading-performance': 'Trading Performance Report',
  commissions: 'IB Commission Report',
  referrals: 'Referral Performance Report',
  'sub-affiliates': 'Sub-Affiliate Report',
}
export type ReportQuery = {
  type: ReportType
  account: string
  from: string
  to: string
  status?: string
  category?: string
  reference?: string
}
export type ReportSnapshot = {
  title: string
  type: ReportType
  scope: string
  from: string
  to: string
  generated: string
  currency: 'USD'
  notice: string
  summary: { label: string; value: string }[]
  columns: string[]
  rows: string[][]
}
export interface ReportService {
  generate(owner: string, query: ReportQuery, signal: AbortSignal): Promise<ReportSnapshot>
}
export function boundary(value: string, end = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('Enter valid UTC dates.')
  const n = Date.parse(value + 'T00:00:00Z')
  if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 10) !== value) throw Error('Enter valid UTC dates.')
  return n + (end ? 86400000 : 0)
}
export function datePreset(preset: string, now = new Date()) {
  const day = now.toISOString().slice(0, 10)
  const t = boundary(day)
  const y = now.getUTCFullYear(),
    m = now.getUTCMonth()
  const iso = (n: number) => new Date(n).toISOString().slice(0, 10)
  const start =
    preset === 'Today'
      ? t
      : preset === 'Last 7 Days'
        ? t - 6 * 86400000
        : preset === 'This Month'
          ? Date.UTC(y, m, 1)
          : preset === 'Last Month'
            ? Date.UTC(y, m - 1, 1)
            : preset === 'Last 3 Months'
              ? Date.UTC(y, m - 2, 1)
              : Date.UTC(y, 0, 1)
  return { from: iso(start), to: preset === 'Last Month' ? iso(Date.UTC(y, m, 1) - 1) : day }
}
export const decimal = (minor: number) => {
  if (!Number.isSafeInteger(minor)) throw Error('Invalid financial amount.')
  const sign = minor < 0 ? '-' : ''
  const n = Math.abs(minor)
  return sign + Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0')
}
