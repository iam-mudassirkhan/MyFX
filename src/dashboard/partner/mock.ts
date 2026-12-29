import { browserMockStorage, withMockLock } from '../mockStorage'
import type { PortalNotification } from '../domain'
import {
  sampleEnd,
  usd,
  validateBook,
  type Book,
  type Campaign,
  type Commission,
  type PartnerService,
  type Profile,
  type Stage,
} from './model'

export const partnerPrefix = 'foxnance.demo-partner.v1.'
export const partnerEvent = 'foxnance:partner-changed'
const profile: Profile = {
  owner: 'demo-client',
  id: 'IB-45678',
  name: 'John Doe',
  status: 'Active',
  code: 'FX45678',
  enrolled: '2025-10-18',
}
const date = (ago: number) => new Date(Date.parse(sampleEnd) - ago * 86400000).toISOString()
function sample(id: string): Book {
  const clients = Array.from({ length: 18 }, (_, i) => ({
    id: 'CL-••' + (41 + i),
    partner: id,
    campaign: i % 3 ? 'primary' : 'academy',
    date: date(390 - i * 21),
    verified: i < 15,
    funded: i < 12,
    active: i < 9,
  }))
  const stages: Stage[] = ['Approved', 'Pending', 'Paid', 'Approved', 'Rejected', 'Paid', 'Paid']
  const commissions = Array.from({ length: 42 }, (_, i): Commission => {
    const status = stages[i % 7]
    const age = i < 18 ? 1 + Math.floor(i * 1.7) : 32 + (i - 18) * 13
    const history: Commission['history'] = [{ status: 'Pending', at: date(age) }]
    if (status !== 'Pending')
      history.push({ status: status === 'Rejected' ? 'Rejected' : 'Approved', at: date(age - 1) })
    if (status === 'Paid') history.push({ status, at: date(age - 2) })
    return {
      id: 'CM-' + (8042 - i),
      event: 'sample-' + i,
      partner: id,
      client: clients[i % Math.min(9, Math.floor((390 - age) / 21) + 1)].id,
      category: i % 3 ? 'Activity' : 'Referral',
      date: date(age),
      amount: usd([6250, 4500, 9875, 5300, 2075, 8400, 3100, 7800][i % 8]),
      status,
      history,
    }
  })
  const network = ['Meridian', 'Atlas', 'Orion', 'Cedar', 'Summit', 'Nova', 'Horizon', 'Solstice'].map(
    (name, i): Book['network'][number] => ({
      id: 'IB-' + (7810 + i),
      name,
      parent: id,
      date: date(2 + i * 19),
      status: i % 5 ? 'Active' : 'Pending',
      referrals: i % 5 ? i + 3 : 0,
    }),
  )
  const book = { clients, commissions, network }
  validateBook(id, book)
  return book
}
type Changes = { owner: string; partner: string; applied?: string; campaigns: Campaign[] }
const root = '/client/partner/'
function recent(book: Book): PortalNotification[] {
  return [
    ...book.commissions.map((c) => ({
      id: c.id,
      title: 'Commission ' + c.status.toLowerCase(),
      at: c.history.at(-1)!.at,
      description: c.id,
      href: root + 'commission-history/' + c.id,
      linkLabel: 'View commission',
      read: false,
    })),
    ...book.clients.map((c) => ({
      id: c.id,
      title: 'New referral',
      at: c.date,
      description: c.id,
      href: root + 'referred-clients',
      linkLabel: 'View referrals',
      read: false,
    })),
    ...book.network.map((a) => ({
      id: a.id,
      title: 'Partner ' + a.status.toLowerCase(),
      at: a.date,
      description: a.name,
      href: root + 'sub-affiliates/' + a.id,
      linkLabel: 'View affiliate',
      read: false,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5)
}
const label = /^[a-z0-9]+(?:[ -][a-z0-9]+)*$/i
const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-')
export function createPartnerService(seed = profile, storage = browserMockStorage): PartnerService {
  const key = partnerPrefix + seed.owner + '.' + seed.id
  let book: Book | undefined
  let memory: string | null = null
  function read(owner: string) {
    if (owner !== seed.owner) throw Error('Partner unavailable')
    let raw
    try {
      const store = storage()
      raw = store ? store.getItem(key) : memory
    } catch {
      raw = memory
    }
    const data: Changes = raw ? JSON.parse(raw) : { owner, partner: seed.id, campaigns: [] }
    const ids = new Set(['primary', 'academy'])
    if (
      data.owner !== owner ||
      data.partner !== seed.id ||
      !Array.isArray(data.campaigns) ||
      (data.applied !== undefined && !Number.isFinite(Date.parse(data.applied)))
    )
      throw Error('Invalid partner record')
    for (const c of data.campaigns) {
      if (
        typeof c.name !== 'string' ||
        c.name.length < 2 ||
        c.active !== true ||
        !label.test(c.name) ||
        c.name.length > 36 ||
        c.id !== slug(c.name) ||
        ids.has(c.id) ||
        !Number.isFinite(Date.parse(c.created))
      )
        throw Error('Invalid campaign')
      ids.add(c.id)
    }
    return data
  }
  function update(owner: string, name?: string) {
    return withMockLock(key, () => {
      const data = read(owner)
      const now = new Date().toISOString()
      if (name === undefined) {
        if (seed.status !== 'Not enrolled' || data.applied) throw Error('Application unavailable')
        data.applied = now
      } else {
        name = name.trim()
        const id = slug(name)
        if (seed.status !== 'Active' || name.length < 2 || name.length > 36 || !label.test(name))
          throw Error('Use 2–36 letters, numbers, single spaces or hyphens.')
        if (['primary', 'academy'].includes(id) || data.campaigns.some((c) => c.id === id))
          throw Error('Campaign already exists.')
        data.campaigns.unshift({ name, id, created: now, active: true })
      }
      const value = JSON.stringify(data)
      try {
        storage()?.setItem(key, value)
      } catch {
        throw Error('Unable to save. Check browser storage.')
      }
      memory = value
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(partnerEvent))
    })
  }
  return {
    apply: (owner) => update(owner),
    campaign: (owner, name) => update(owner, name),
    async read(owner, signal) {
      signal.throwIfAborted()
      const data = read(owner)
      const status = seed.status === 'Not enrolled' && data.applied ? 'Pending' : seed.status
      if (status !== 'Active')
        return {
          profile: { ...seed, status, code: '' },
          links: [],
          clients: [],
          commissions: [],
          network: [],
          activity:
            status === 'Pending' && data.applied
              ? [
                  {
                    id: 'partner-application',
                    title: 'Partner application submitted',
                    at: data.applied,
                    description: 'Awaiting review',
                    href: root + 'dashboard',
                    linkLabel: 'Review status',
                    read: false,
                  },
                ]
              : [],
        }
      book ??= sample(seed.id)
      const links = [
        { id: 'primary', name: 'Primary link', created: seed.enrolled, active: true },
        ...data.campaigns,
        { id: 'academy', name: 'Academy', created: '2025-11-01', active: true },
      ].map((c) => ({
        ...c,
        url:
          'https://example.invalid/join?ref=' +
          encodeURIComponent(seed.code) +
          (c.id === 'primary' ? '' : '&campaign=' + c.id),
      }))
      return structuredClone({ ...book, profile: seed, links, activity: recent(book) })
    },
  }
}
export const partnerService = createPartnerService()
