import { browserMockStorage, withMockLock, type MockStoragePort } from '../mockStorage'
import { demoAnnouncements, visibleAnnouncement } from './announcements'
import type { Announcement, Notice, NoticeQuery, NoticeTarget, NotificationDependencies, NotificationService } from './model'

export const notificationPrefix = 'foxnance.demo-notice-state.v1.'
export const notificationEvent = 'foxnance:notice-state-changed'
type ReadState = { version: 1; owner: string; entries: { id: string; read: boolean }[] }
const safeId = (id: string) => typeof id === 'string' && /^[a-zA-Z0-9_.:•-]{1,180}$/.test(id)

export function targetPath(target: NoticeTarget): string | null {
  const id = target.id
  if (id !== undefined && !/^[a-zA-Z0-9_-]{1,180}$/.test(id)) return null
  const encoded = id ? encodeURIComponent(id) : ''
  switch (target.kind) {
    case 'account': return id ? '/client/trading-accounts/' + encoded : null
    case 'verification': return id ? null : '/client/kyc-verification'
    case 'deposit': return id ? '/client/funds/deposit/' + encoded : null
    case 'withdrawal': return id ? '/client/funds/withdraw/' + encoded : null
    case 'transfer': return id ? '/client/funds/transfer/' + encoded : null
    case 'commission': return id ? '/client/partner/commission-history/' + encoded : null
    case 'affiliate': return id ? '/client/partner/sub-affiliates/' + encoded : null
    case 'participation': return id ? '/client/promotions/participation/' + encoded : null
    case 'referrals': return id ? null : '/client/partner/referred-clients'
    case 'partner': return id ? null : '/client/partner/dashboard'
    case 'transactions': return id ? '/client/funds/transactions/' + encoded : '/client/funds/transactions'
    case 'support': return id ? '/client/support/tickets/' + encoded : null
    default: return null
  }
}

export function createNotificationService(deps: NotificationDependencies, options: {
  storage?: () => MockStoragePort | null; notify?: () => void; now?: () => number; announcements?: readonly Announcement[]
} = {}): NotificationService {
  const storage = options.storage ?? browserMockStorage
  const now = options.now ?? Date.now
  const catalog = options.announcements ?? demoAnnouncements
  const memory = new Map<string, ReadState>()
  const key = (owner: string) => notificationPrefix + encodeURIComponent(owner)
  function check(owner: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!deps.authorized(owner)) throw new Error('Notifications are unavailable for this profile.')
  }
  function read(owner: string): ReadState {
    const empty: ReadState = { version: 1, owner, entries: [] }
    const store = storage()
    if (!store) return memory.get(owner) ?? empty
    const raw = store.getItem(key(owner))
    if (raw === null) return empty
    const data = JSON.parse(raw) as ReadState
    if (data.version !== 1 || data.owner !== owner || !Array.isArray(data.entries) ||
      data.entries.some(e => !e || !safeId(e.id) || typeof e.read !== 'boolean') ||
      new Set(data.entries.map(e => e.id)).size !== data.entries.length) throw new Error('Stored notification state is invalid.')
    return data
  }
  function available(id: string) {
    return catalog.find(a => a.id === id && visibleAnnouncement(a, now())) ?? null
  }
  async function collect(owner: string, signal: AbortSignal) {
    check(owner, signal)
    const [legacy, events, workspace] = await Promise.all([
      deps.legacy(owner, signal), deps.events(owner, signal), deps.workspace?.(owner, signal),
    ])
    check(owner, signal)
    const overrides = new Map(read(owner).entries.map(e => [e.id, e.read]))
    const notices = [...events, ...(workspace?.notices ?? []), ...legacy]
    const seen = new Set<string>(), sources = new Set<string>()
    const result: Notice[] = []
    for (const n of notices) {
      if (!safeId(n.id) || !safeId(n.sourceEventId) || !Number.isFinite(Date.parse(n.at)) ||
        seen.has(n.id) || sources.has(n.sourceEventId) ||
        (n.category === 'promotions' && workspace && !workspace.promotionAllowed(n.at))) continue
      seen.add(n.id); sources.add(n.sourceEventId)
      result.push({ ...n, read: overrides.get(n.id) ?? n.read })
    }
    for (const a of catalog) {
      const id = 'announcement:' + a.id
      if (!visibleAnnouncement(a, now()) || !safeId(id) || seen.has(id)) continue
      seen.add(id)
      result.push({ id, sourceEventId: id, title: a.title, message: a.summary, at: a.publishedAt,
        category: 'announcements', priority: a.priority, read: overrides.get(id) ?? false, announcementId: a.id })
    }
    return { items: result.sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id)),
      ...(workspace?.unavailable ? { workspaceUnavailable: true } : {}) }
  }
  async function update(owner: string, signal: AbortSignal, id?: string, value = true) {
    check(owner, signal)
    // Resolve only visible, owned records. Bulk scope is every currently visible notice, across all pages.
    const { items } = await collect(owner, signal)
    if (id && !items.some(n => n.id === id)) throw new Error('Notification unavailable.')
    const selected = id ? [id] : items.map(n => n.id)
    await withMockLock(key(owner), () => {
      check(owner, signal)
      const data = read(owner)
      const entries = new Map(data.entries.map(e => [e.id, e.read]))
      let changed = false
      for (const item of selected) {
        const current = items.find(n => n.id === item)!
        if ((entries.get(item) ?? current.read) !== value) { entries.set(item, value); changed = true }
      }
      if (!changed) return
      const next: ReadState = { version: 1, owner, entries: [...entries].map(([id, read]) => ({ id, read })) }
      const store = storage()
      if (store) store.setItem(key(owner), JSON.stringify(next))
      else memory.set(owner, next)
      options.notify?.()
    })
  }
  return {
    async summary(owner, signal) {
      const { items, ...availability } = await collect(owner, signal)
      return { total: items.length, unread: items.filter(n => !n.read).length,
        important: items.filter(n => n.priority !== 'general').length, recent: items.slice(0, 5), ...availability }
    },
    async list(owner, query: NoticeQuery, signal) {
      const { items: all, ...availability } = await collect(owner, signal)
      const search = query.search?.trim().toLowerCase() ?? ''
      const from = query.from && /^\d{4}-\d{2}-\d{2}$/.test(query.from) ? Date.parse(query.from + 'T00:00:00Z') : undefined
      const to = query.to && /^\d{4}-\d{2}-\d{2}$/.test(query.to) ? Date.parse(query.to + 'T23:59:59.999Z') : undefined
      let items = all.filter(n => (!search || (n.title + ' ' + n.message).toLowerCase().includes(search)) &&
        (!query.category || n.category === query.category) && (!query.read || n.read === (query.read === 'read')) &&
        (!query.priority || n.priority === query.priority) && (!query.announcementsOnly || n.category === 'announcements') &&
        (from === undefined || Date.parse(n.at) >= from) && (to === undefined || Date.parse(n.at) <= to))
      if (query.sort === 'oldest') items = items.slice().sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
      const size = Number.isSafeInteger(query.size) ? Math.max(1, Math.min(50, query.size!)) : 10
      const pages = Math.max(1, Math.ceil(items.length / size))
      const page = Number.isSafeInteger(query.page) ? Math.max(1, Math.min(pages, query.page!)) : 1
      return { items: items.slice((page - 1) * size, page * size), total: items.length, page, pages, ...availability }
    },
    async detail(owner, id, signal) { return (await collect(owner, signal)).items.find(n => n.id === id) ?? null },
    async announcement(owner, id, signal) { check(owner, signal); return available(id) },
    setRead: (owner, id, value, signal) => update(owner, signal, id, value),
    markAllRead: (owner, signal) => update(owner, signal),
    async destination(owner, target, signal) {
      check(owner, signal)
      const path = targetPath(target)
      return path && await deps.resolve(owner, target, signal) ? path : null
    },
  }
}
