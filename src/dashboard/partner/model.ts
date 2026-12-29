import type { Money, PortalNotification } from '../domain'

export type PartnerStatus = 'Not enrolled' | 'Pending' | 'Active' | 'Restricted' | 'Rejected' | 'Suspended'
export type Profile = {
  owner: string
  id: string
  name: string
  status: PartnerStatus
  code: string
  enrolled: string
}
export type Campaign = { id: string; name: string; created: string; active: boolean }
export type Referral = {
  id: string
  partner: string
  campaign: string
  date: string
  verified: boolean
  funded: boolean
  active: boolean
}
export type Affiliate = {
  id: string
  parent: string
  name: string
  date: string
  referrals: number
  status: 'Active' | 'Pending'
}
export type Stage = 'Pending' | 'Approved' | 'Paid' | 'Rejected'
export type Commission = {
  id: string
  partner: string
  event: string
  client: string
  amount: Money
  date: string
  category: 'Referral' | 'Activity'
  status: Stage
  history: { status: Stage; at: string }[]
}
export type Book = { clients: Referral[]; commissions: Commission[]; network: Affiliate[] }
export type Snapshot = Book & {
  profile: Profile
  links: (Campaign & { url: string })[]
  activity: PortalNotification[]
}
export interface PartnerService {
  read(owner: string, signal: AbortSignal): Promise<Snapshot>
  apply(owner: string): Promise<void>
  campaign(owner: string, name: string): Promise<void>
}

const transitions: Record<Stage, Stage[]> = {
  Pending: ['Approved', 'Rejected'],
  Approved: ['Paid'],
  Paid: [],
  Rejected: [],
}
export function totals(rows: Commission[]) {
  const sums = { Pending: 0, Approved: 0, Paid: 0, Rejected: 0 }
  const events = new Set<string>(),
    ids = new Set<string>()
  for (const row of rows) {
    if (
      events.has(row.event) ||
      ids.has(row.id) ||
      row.amount.currency !== 'USD' ||
      !Number.isSafeInteger(row.amount.minor) ||
      row.amount.minor <= 0
    )
      throw Error('Invalid commission')
    events.add(row.event)
    ids.add(row.id)
    if (
      row.history[0]?.status !== 'Pending' ||
      row.history[0].at !== row.date ||
      row.history.at(-1)?.status !== row.status ||
      row.history.some(
        ({ status, at }, i, h) =>
          !Number.isFinite(Date.parse(at)) ||
          (i > 0 && (!transitions[h[i - 1].status].includes(status) || Date.parse(at) < Date.parse(h[i - 1].at))),
      )
    )
      throw Error('Invalid commission lifecycle')
    sums[row.status] += row.amount.minor
    if (!Number.isSafeInteger(sums[row.status])) throw Error('Invalid amount')
  }
  const earned = sums.Approved + sums.Paid
  if (!Number.isSafeInteger(earned)) throw Error('Invalid total')
  return { ...sums, earned }
}
export function validateBook(id: string, book: Book) {
  totals(book.commissions)
  const clients = new Set(book.clients.map((c) => c.id))
  if (
    clients.size !== book.clients.length ||
    book.clients.some((c) => c.partner !== id) ||
    book.commissions.some((c) => c.partner !== id || !clients.has(c.client)) ||
    new Set(book.network.map((a) => a.id)).size !== book.network.length ||
    book.network.some((a) => a.id === id || a.parent !== id)
  )
    throw Error('Invalid partner relationship')
}
export const usd = (minor: number): Money => ({ minor, currency: 'USD' })
export const sampleEnd = '2026-12-28'
export function trend(rows: Commission[], days: number) {
  const end = Date.parse(sampleEnd)
  return Array.from({ length: days }, (_, i) => {
    const at = new Date(end - (days - 1 - i) * 86400000).toISOString()
    const earned = rows.filter((r) =>
      r.history.some((e) => e.status === 'Approved' && e.at.slice(0, 10) === at.slice(0, 10)),
    )
    return { at, equity: usd(totals(earned).earned) }
  })
}
