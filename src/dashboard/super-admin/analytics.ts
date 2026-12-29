import { safeAdd } from '../depositConfig'
import type { HistoryTransaction } from '../transactionDomain'
import type { Period, Trend } from './domain'

const day = 86400000
const iso = (at: number) => new Date(at).toISOString().slice(0,10)
export const ranges = { '1D': 1, '7D': 7, '1M': 30, '3M': 90, '6M': 180, '1Y': 365, YTD: 0 }
export function periodFor(range: keyof typeof ranges, now = Date.now()): Period {
  const to = iso(now)
  return { from: range === 'YTD' ? to.slice(0,4) + '-01-01' : iso(now - (ranges[range]-1)*day), to }
}
export function boundaries({ from, to }: Period) {
  const start = Date.parse(from), end = Date.parse(to) + day
  if (![start,end].every(Number.isFinite) || iso(start) !== from || iso(end-day) !== to ||
    end <= start || end-start > 366*day) throw new Error('Choose 1–366 UTC days.')
  return { start, end, previous: start-(end-start) }
}
function trend(current: number, previous: number): Trend {
  const ratio = previous ? Number((BigInt(current)-BigInt(previous))*10000n/BigInt(previous))/100 : null
  return { value: { minor: current, currency: 'USD' }, change: ratio }
}
export function funding(entries: readonly HistoryTransaction[], period: Period) {
  const { start, end, previous } = boundaries(period)
  const totals = { deposit: [0,0], withdrawal: [0,0] }
  for (const item of entries) {
    if (item.status !== 'completed' || item.type === 'transfer') continue
    const at = Date.parse(item.updatedAt)
    if (!Number.isFinite(at) || item.amount.currency !== 'USD') throw new Error('Unsupported history record')
    if (at < previous || at >= end) continue
    const pair = totals[item.type], index = at >= start ? 0 : 1
    pair[index] = safeAdd(pair[index], Math.abs(item.amount.minor))
  }
  return { deposits: trend(totals.deposit[0],totals.deposit[1]), withdrawals: trend(totals.withdrawal[0],totals.withdrawal[1]) }
}

// Independent illustrative series, never ledger entries or MT5 reports.
export function simulatedAnalytics(period: Period) {
  const { start, end, previous } = boundaries(period)
  function volume(from: number, to: number) {
    let sum = 0
    for (let t=from; t<to; t+=day) sum = safeAdd(sum, 36400000 + Math.round(5800000*Math.sin(t/day/14)))
    return sum
  }
  const length = end-start === day ? 24 : Math.min(42,(end-start)/day)
  const sessions = Array.from({length}, (_,i) => {
    const at = start + Math.floor(i*(end-start)/length)
    const t = at/day
    const cycle = (t - Date.UTC(2025,0,1)/day) / 16
    const value = Math.round(13200 + 2700*Math.sin(cycle) + 430*Math.sin(t*1.95) +
      290*Math.cos(t*.83) + 1300*Math.sin((t%1)*Math.PI))
    return { at: new Date(at).toISOString(), value }
  })
  return { sessions, volume: trend(volume(start,end),volume(previous,start)) }
}
