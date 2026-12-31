import { accounts as accountTypes } from '../data/tradingAccounts'
import { mockAccountCreation } from './mockAccountCreation'
import { mockAccountRepository } from './mockAccountRepository'
import { mockVerification, mockVerificationRepository, verificationEligibility } from './mockVerification'
import { statusLabels } from './kycConfig'
import { createMockDeposits } from './mockDeposits'
import { createMockTransfers } from './mockTransfers'
import { createMockHistory } from './mockHistory'
import { createMockWithdrawals } from './mockWithdrawals'
import { withdrawalLabels } from './withdrawalConfig'
import { mockFinancialRepository } from './mockFinancialRepository'
import { partnerService } from './partner/mock'
import { createPromotionAdapter } from './promotions/adapter'
import { createNotificationAdapter } from './notifications/adapter'
import { createClientWorkspaceService } from './clientWorkspace/service'
import type { AccountSummary, FinancialTransaction, Money, PerformanceRange, PortalNotification, PortalServices, TradingAccount } from './domain'

const usd = (minor: number): Money => ({ minor, currency: 'USD' })
function accountType(id: string) {
  const type = accountTypes.find((item) => item.id === id)
  if (!type) throw new Error('Unknown account type')
  return type
}
const accounts: readonly TradingAccount[] = [
  { id: 'live-prime', reference: 'MT5-784563', name: accountType('fox-prime').title, kind: 'live', platform: 'MT5', balance: usd(350000), equity: usd(382050), usedMargin: usd(50000), leverage: accountType('fox-prime').maxLeverage, status: 'active', createdAt: '2025-01-10T09:00:00Z', marginLevelBasisPoints: 76410 },
  { id: 'live-start', reference: 'MT5-784564', name: accountType('fox-start').title, kind: 'live', platform: 'MT5', balance: usd(150000), equity: usd(150000), usedMargin: usd(0), leverage: accountType('fox-start').maxLeverage, status: 'active', createdAt: '2025-01-14T09:00:00Z' },
  { id: 'demo-start', reference: 'MT5-784565', name: accountType('fox-start').title, kind: 'demo', platform: 'MT5', balance: usd(1000000), equity: usd(1000000), usedMargin: usd(0), leverage: accountType('fox-start').maxLeverage, status: 'active', createdAt: '2025-01-18T09:00:00Z' },
]
const transactions: readonly FinancialTransaction[] = [
  { id: 'tx-003', accountId: 'live-prime', type: 'deposit', amount: usd(150000), at: '2025-01-29T10:24:00Z', status: 'completed' },
  { id: 'tx-002', accountId: 'live-start', type: 'withdrawal', amount: usd(-50000), at: '2025-01-27T15:16:00Z', status: 'completed' },
  { id: 'tx-001', accountId: 'live-prime', type: 'transfer', amount: usd(20000), at: '2025-01-25T11:07:00Z', status: 'completed' },
]
const notifications: readonly PortalNotification[] = [
  { id: 'notice-001', title: 'Demo deposit recorded', description: 'The sample deposit is visible in Recent Transactions.', at: '2025-01-29T10:24:00Z', read: false },
  { id: 'notice-002', title: 'Welcome to Foxnance', description: 'Explore your demo accounts and account overview.', at: '2025-01-25T11:07:00Z', read: true },
]
const days: Record<PerformanceRange, number> = { '1D': 1, '1W': 7, '1M': 28, '3M': 90, '6M': 180, '1Y': 365 }
const baselines: Record<PerformanceRange, number> = { '1D': 527600, '1W': 512500, '1M': 482000, '3M': 454000, '6M': 422000, '1Y': 398000 }
const fluctuations = [0, 4000, 4900, 8500, -3000, 4500, 7500, 7300, -2000, -5500, 3300, 8000, 5200, 1000, -3300, 5000, 1900, 7400, 2200, 11200, 3900, -1400, 7100, -2100, 3800, -2500, 2800, -1900, 0]
const clientId = 'demo-client'

async function prepare<T>(userId: string, signal: AbortSignal, value: () => T): Promise<T> {
  signal.throwIfAborted()
  if (userId !== clientId) throw new Error('Demo client data is unavailable')
  return value()
}

// A separate synthetic owner's record exercises isolation without exposing it in the UI.
const foreignAccount: TradingAccount = { ...accounts[1], id: 'other-client-account', reference: 'DEMO-OTHER' }
const records = [...accounts, foreignAccount]
const owners: Readonly<Record<string, string>> = {
  ...Object.fromEntries(accounts.map((account) => [account.id, clientId])),
  [foreignAccount.id]: 'other-demo-client',
}
function baseAccounts(userId: string) {
  return [...records.filter((account) => owners[account.id] === userId), ...mockAccountRepository.accounts(userId)]
}
function ownedAccounts(userId: string) {
  return mockFinancialRepository.applyBalances(userId, baseAccounts(userId))
}
function summaryFor(live: readonly TradingAccount[]): AccountSummary {
  const balance = live.reduce((total, account) => total + account.balance.minor, 0)
  const equity = live.reduce((total, account) => total + account.equity.minor, 0)
  const usedMargin = live.reduce((total, account) => total + account.usedMargin.minor, 0)
  const profit = equity - balance
  return {
    balance: usd(balance), equity: usd(equity), freeMargin: usd(equity - usedMargin),
    floatingProfit: usd(profit), returnBasisPoints: balance === 0 ? 0 : Math.round(profit * 10000 / balance),
  }
}

function summary() {
  return summaryFor(ownedAccounts(clientId).filter((account) => account.kind === 'live'))
}

const positionSnapshot = (account: TradingAccount) => account.id === 'live-start' ? 'clear' as const : account.id === 'live-prime' ? 'open' as const : 'unknown' as const

const deposits = createMockDeposits(mockFinancialRepository, (id) => id === clientId,
  (id, signal) => prepare(id, signal, () => ownedAccounts(id)), mockVerification)

const history = createMockHistory(mockFinancialRepository, (id) => id === clientId, baseAccounts, transactions)

export const demoServices: PortalServices = {
  financialEvidence: {
    async movements(owner,signal) {
      return prepare(owner,signal,()=>mockFinancialRepository.read(owner).movements.map(({id,transactionId,accountId,amount,at})=>
        ({id,transactionId,accountId,amount:{minor:amount.minor,currency:amount.currency},at})))
    },
  },
  workspace: createClientWorkspaceService(() => demoServices, id => id === clientId),
  notifications: createNotificationAdapter(() => demoServices, id => id === clientId),
  promotions: createPromotionAdapter(() => demoServices),
  reports: {
    async generate(owner, query, signal) {
      const { createReportService } = await import('./reports/service')
      return createReportService(() => demoServices).generate(owner, query, signal)
    },
  },
  partner: partnerService,
  deposits,
  transfers: createMockTransfers(mockFinancialRepository, (id) => id === clientId, baseAccounts, verificationEligibility, positionSnapshot),
  history,
  // Position state is explicit for the two fictional live accounts. Other snapshots are unavailable.
  withdrawals: createMockWithdrawals(mockFinancialRepository, (id) => id === clientId, baseAccounts, verificationEligibility,
    positionSnapshot),
  verification: mockVerification,
  dashboard: {
    summary: (userId, signal) => prepare(userId, signal, summary),
    performance: (userId, range, signal) => prepare(userId, signal, () => {
      const end = Date.UTC(2025, 0, 29, 18)
      const duration = days[range] * 86400000
      const baseline = baselines[range]
      const equity = summaryFor(accounts.filter((account) => account.kind === 'live')).equity.minor
      return fluctuations.map((noise, index) => {
        const progress = index / (fluctuations.length - 1)
        const minor = Math.round(baseline + (equity - baseline) * progress + noise * Math.min(1, days[range] / 28))
        return { at: new Date(Math.round(end - duration * (1 - progress))).toISOString(), equity: usd(minor) }
      })
    }),
    notifications: async (userId, signal) => {
      const [activity, promotionActivity] = await Promise.all([
        partnerService.read(userId, signal).then(s => s.activity.slice(0, 2), () => []),
        demoServices.promotions.activity(userId, signal).catch(() => []),
      ])
      return prepare(userId, signal, () => {
        const { deposits, withdrawals, transfers } = mockFinancialRepository.read(userId)
        return {
          items: [...mockVerificationRepository.read(userId).requests.slice().reverse().map((request) => {
            const latest = request.history.at(-1)!
            return { id: request.id + '-' + latest.status, title: 'Verification · ' + statusLabels[latest.status],
              description: 'Your simulated verification request was updated.', at: latest.at, read: false }
          }), ...deposits.slice().reverse().map((d) => ({
            id: d.id + '-' + d.status, title: 'Deposit · ' + d.status,
            description: 'Your simulated deposit request was updated.', at: d.history.at(-1)!.at, read: false,
            href: '/client/funds/deposit/' + d.id, linkLabel: 'View deposit details',
          })), ...withdrawals.map((request) => ({
            id: request.id + '-' + request.history.length,
            title: 'Withdrawal · ' + withdrawalLabels[request.status],
            description: 'Your simulated withdrawal request was updated.',
            at: request.history.at(-1)!.at, read: false,
            href: '/client/funds/withdraw/' + request.id, linkLabel: 'View withdrawal details',
          })), ...transfers.map((t) => ({
            id: t.id + '-' + t.status, title: 'Internal transfer · ' + t.status.replaceAll('_', ' '),
            description: 'Your simulated transfer was updated.', at: t.history.at(-1)!.at, read: false,
            href: '/client/funds/transfer/' + t.id, linkLabel: 'View transfer details',
          })), ...notifications, ...activity, ...promotionActivity].sort((a, b) => b.at.localeCompare(a.at)),
        }
      })
    },
  },
  accounts: {
    creation: mockAccountCreation,
    list: (userId, signal) => prepare(userId, signal, () => ({ items: ownedAccounts(userId) })),
    detail: (userId, id, signal) => prepare(userId, signal, () => ownedAccounts(userId).find((account) => account.id === id) ?? null),
    summary: (userId, kind, signal) => prepare(userId, signal, () => summaryFor(ownedAccounts(userId).filter((account) => account.kind === kind))),
    performance: (userId, id, range, signal) => prepare(userId, signal, () => {
      const account = baseAccounts(userId).find((item) => item.id === id)
      if (!account) return null
      if (account.id.startsWith('sim-')) return []
      const end = Date.UTC(2025, 0, 29, 18)
      const finish = account.equity.minor
      const start = finish - Math.min(finish, Math.round(finish * Math.min(days[range], 90) / 900))
      return fluctuations.map((noise, index) => {
        const intervals = fluctuations.length - 1
        const trend = Math.round((finish - start) * index / intervals)
        const variation = Math.round(noise * Math.min(28, days[range]) * finish / (28 * 532050))
        return { at: new Date(Math.round(end - days[range] * 86400000 * (intervals - index) / intervals)).toISOString(),
          equity: usd(start + trend + variation) }
      })
    }),
  },
  transactions: { async recent(userId, signal) {
    const page = await history.list(userId, { limit: 5 }, signal)
    return { items: page.items.map((t): FinancialTransaction => ({
      id: t.id, reference: t.legacy ? undefined : t.id, accountId: t.accountId, type: t.type,
      amount: t.amount, at: t.createdAt, status: t.status, detailPath: t.detailPath ?? '/client/funds/transactions/' + t.id,
    })) }
  } },
}
