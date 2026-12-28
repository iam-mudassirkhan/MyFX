import type { AccountSummary, FinancialTransaction, Money, PerformanceRange, PortalNotification, PortalServices, TradingAccount } from './domain'

const usd = (minor: number): Money => ({ minor, currency: 'USD' })
const accounts: readonly TradingAccount[] = [
  { id: 'live-prime', reference: 'MT5-784563', name: 'Fox Prime', kind: 'live', platform: 'MT5', balance: usd(350000), equity: usd(382050), usedMargin: usd(50000), leverage: '1:500', status: 'active' },
  { id: 'live-start', reference: 'MT5-784564', name: 'Fox Start', kind: 'live', platform: 'MT5', balance: usd(150000), equity: usd(150000), usedMargin: usd(0), leverage: '1:500', status: 'active' },
  { id: 'demo-start', reference: 'MT5-784565', name: 'Fox Start', kind: 'demo', platform: 'MT5', balance: usd(1000000), equity: usd(1000000), usedMargin: usd(0), leverage: '1:500', status: 'active' },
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

function prepare<T>(userId: string, signal: AbortSignal, value: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const timeout = setTimeout(() => {
      signal.removeEventListener('abort', cancel)
      if (userId !== clientId) reject(new Error('Demo client data is unavailable'))
      else resolve(value())
    }, 140)
    function cancel() {
      clearTimeout(timeout)
      reject(signal.reason)
    }
    signal.addEventListener('abort', cancel, { once: true })
  })
}

function summary(): AccountSummary {
  const live = accounts.filter((account) => account.kind === 'live')
  const balance = live.reduce((total, account) => total + account.balance.minor, 0)
  const equity = live.reduce((total, account) => total + account.equity.minor, 0)
  const usedMargin = live.reduce((total, account) => total + account.usedMargin.minor, 0)
  const profit = equity - balance
  return {
    balance: usd(balance), equity: usd(equity), freeMargin: usd(equity - usedMargin),
    floatingProfit: usd(profit), returnBasisPoints: balance === 0 ? 0 : Math.round(profit * 10000 / balance),
  }
}

export const demoServices: PortalServices = {
  dashboard: {
    summary: (userId, signal) => prepare(userId, signal, summary),
    performance: (userId, range, signal) => prepare(userId, signal, () => {
      const end = Date.UTC(2025, 0, 29, 18)
      const duration = days[range] * 86400000
      const baseline = baselines[range]
      const equity = summary().equity.minor
      return fluctuations.map((noise, index) => {
        const progress = index / (fluctuations.length - 1)
        const minor = Math.round(baseline + (equity - baseline) * progress + noise * Math.min(1, days[range] / 28))
        return { at: new Date(Math.round(end - duration * (1 - progress))).toISOString(), equity: usd(minor) }
      })
    }),
    notifications: (userId, signal) => prepare(userId, signal, () => ({ items: notifications })),
  },
  accounts: { list: (userId, signal) => prepare(userId, signal, () => ({ items: accounts })) },
  transactions: { recent: (userId, signal) => prepare(userId, signal, () => ({ items: transactions })) },
}
