import type { PortalServices } from '../domain'
import { demoProfile } from '../demoProfile'
import { statusLabels } from '../kycConfig'
import { supportCategories, type ClientWorkspaceRecord, type DisplayPreferences,
  type RelatedItem, type Ticket, type TicketInput } from './model'
import { workspaceStore, type createWorkspaceStore } from './store'

type Store = ReturnType<typeof createWorkspaceStore>
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const zones = ['UTC', 'Europe/London', 'America/New_York', 'Asia/Dubai']
const clean = (text: string, min: number, max: number) =>
  typeof text === 'string' && text.trim().length >= min && text.trim().length <= max && !Array.from(text).some(c => { const n = c.charCodeAt(0); return n < 32 && ![9, 10, 13].includes(n) })
const sameTarget = (a: TicketInput['related'], b: TicketInput['related']) => a?.kind === b?.kind && a?.id === b?.id
function checkKey(key: string) { if (!uuid.test(key)) throw new Error('Invalid request reference.') }
function activity(record: ClientWorkspaceRecord, type: ClientWorkspaceRecord['activity'][number]['type']) {
  record.activity.unshift({ id: crypto.randomUUID(), type, at: new Date().toISOString() })
  record.activity = record.activity.slice(0, 100)
}
function ticketFor(record: ClientWorkspaceRecord, id: string) {
  return record.tickets.find(t => t.id === id && t.owner === record.owner) ?? null
}

export function createClientWorkspaceService(services: () => PortalServices, authorized: (owner: string) => boolean,
  store: Store = workspaceStore) {
  function check(owner: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!authorized(owner)) throw new Error('Client workspace unavailable.')
  }
  async function related(owner: string, signal: AbortSignal): Promise<RelatedItem[]> {
    check(owner, signal)
    const s = services()
    const [accounts, history, partner, promotions] = await Promise.all([
      s.accounts.list(owner, signal), s.history.list(owner, { limit: 100 }, signal),
      s.partner.read(owner, signal), s.promotions.snapshot(owner, signal),
    ])
    return [
      { kind: 'verification', label: 'KYC verification' },
      ...accounts.items.map(a => ({ kind: 'account' as const, id: a.id, label: a.name + ' · ' + a.reference })),
      ...history.items.map(t => ({ kind: t.type, id: t.id, label: t.type + ' · ' + t.id })),
      ...partner.commissions.map(c => ({ kind: 'commission' as const, id: c.id, label: 'Commission · ' + c.id })),
      ...promotions.participations.map(p => ({ kind: 'participation' as const, id: p.id, label: 'Promotion · ' + p.id })),
    ]
  }
  return {
    support: {
      related,
      async list(owner, query, signal) {
        check(owner, signal)
        const search = query.search?.trim().toLowerCase() ?? ''
        const all = store.read(owner).tickets.filter(t => (!search || (t.subject + ' ' + t.reference).toLowerCase().includes(search)) &&
          (!query.category || t.category === query.category) && (!query.status || t.status === query.status))
          .sort((a, b) => (query.sort === 'oldest' ? 1 : -1) * a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id))
        const pages = Math.max(1, Math.ceil(all.length / 10)), page = Math.max(1, Math.min(pages, Number.isSafeInteger(query.page) ? query.page! : 1))
        return { items: all.slice((page - 1) * 10, page * 10), total: all.length, pages, page }
      },
      async detail(owner, id, signal) { check(owner, signal); return ticketFor(store.read(owner), id) },
      async create(owner, input, key, signal) {
        check(owner, signal); checkKey(key)
        if (!clean(input.subject, 5, 100) || !clean(input.description, 10, 2000) ||
          !supportCategories.some(([id]) => id === input.category)) throw new Error('Check the ticket fields and character limits.')
        if (input.related && !(await related(owner, signal)).some(r => sameTarget(r, input.related))) throw new Error('Related item unavailable.')
        return store.update(owner, record => {
          check(owner, signal)
          const operation = 'create:' + key, prior = record.operations.find(o => o.key === operation)
          if (prior) {
            const t = ticketFor(record, prior.result)
            if (!t || t.subject !== input.subject.trim() || t.category !== input.category ||
              t.messages[0].text !== input.description.trim() || !sameTarget(t.related, input.related)) throw new Error('Request reference already used.')
            return t
          }
          const at = new Date().toISOString(), id = 'SUP-' + key
          const ticket: Ticket = { id, reference: id, owner, subject: input.subject.trim(), category: input.category,
            status: 'open', related: input.related ? { kind: input.related.kind, id: input.related.id } : undefined,
            createdAt: at, updatedAt: at, messages: [{ id: 'message-' + key, author: 'client', text: input.description.trim(), at }],
            history: [{ status: 'open', at }], seenSupportIds: [] }
          record.tickets.push(ticket); record.operations.push({ key: operation, result: id })
          return ticket
        })
      },
      async reply(owner, id, text, key, signal) {
        check(owner, signal); checkKey(key)
        if (!clean(text, 1, 2000)) throw new Error('Enter a reply of up to 2,000 characters.')
        await store.update(owner, record => {
          check(owner, signal)
          const ticket = ticketFor(record, id)
          if (!ticket || ticket.status === 'closed') throw new Error('This ticket cannot receive replies.')
          const messageId = 'reply-' + key, prior = ticket.messages.find(m => m.id === messageId)
          if (prior) { if (prior.text !== text.trim()) throw new Error('Request reference already used.'); return }
          const at = new Date().toISOString()
          ticket.messages.push({ id: messageId, author: 'client', text: text.trim(), at })
          ticket.updatedAt = at
          if (ticket.status === 'awaiting_client' || ticket.status === 'resolved') {
            ticket.status = 'pending_review'; ticket.history.push({ status: ticket.status, at })
          }
        })
      },
      async markSeen(owner, id, signal) {
        check(owner, signal)
        await store.update(owner, record => {
          const t = ticketFor(record, id)
          if (!t) throw new Error('Ticket unavailable.')
          t.seenSupportIds = t.messages.filter(m => m.author === 'support').map(m => m.id)
        })
      },
      async notices(owner, signal) {
        check(owner, signal)
        return store.read(owner).tickets.flatMap(t => [
          { id: t.id + ':created', ticketId: t.id, title: 'Support ticket created', at: t.createdAt },
          ...t.history.slice(1).map((h, i) => ({ id: t.id + ':status-' + (i + 1), ticketId: t.id, title: 'Support ticket · ' + h.status.replaceAll('_', ' '), at: h.at })),
          ...t.messages.filter(m => m.author === 'support').map(m => ({
            id: t.id + ':' + m.id, ticketId: t.id, title: 'Support reply received', at: m.at,
          })),
        ])
      },
    },
    profile: {
      async get(owner, signal) {
        check(owner, signal)
        const [kyc, partner] = await Promise.all([services().verification.current(owner, signal), services().partner.read(owner, signal)])
        return { displayName: store.read(owner).displayName ?? demoProfile('CLIENT').name,
          clientId: demoProfile('CLIENT').clientReference!, email: 'client@foxnance.com',
          verification: statusLabels[kyc.status], partner: partner.profile.status, contactRequests: store.read(owner).contactRequests ?? [] }
      },
      async update(owner, name, signal) {
        check(owner, signal)
        if (!clean(name, 2, 60) || !/^[\p{L}\p{M} .'-]+$/u.test(name.trim())) throw new Error('Use 2–60 letters, spaces or name punctuation.')
        await store.update(owner, record => { record.displayName = name.trim(); activity(record, 'profile') })
      },
      async requestContact(owner, kind, value, signal) {
        check(owner, signal)
        const valid = kind === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.length <= 254
          : kind === 'phone' && /^\+[1-9]\d{6,14}$/.test(value.trim())
        if (!valid) throw new Error('Enter a valid email or international phone number.')
        await store.update(owner, record => {
          // Only the request type and status are retained. Contact values are discarded.
          record.contactRequests ??= []
          if (record.contactRequests.some(r => r.kind === kind && r.status === 'pending')) return
          record.contactRequests.push({ id: crypto.randomUUID(), kind, status: 'pending', at: new Date().toISOString() })
          activity(record, 'contact_demo')
        })
      },
    },
    security: {
      async get(owner, signal) {
        check(owner, signal); const r = store.read(owner)
        return { mfaPreview: r.mfaPreview, activity: r.activity }
      },
      async simulatePassword(owner, current, next, confirmation, signal) {
        check(owner, signal)
        if (current !== '123456' || next.length < 12 || next.length > 128 || !/[A-Z]/.test(next) ||
          !/[a-z]/.test(next) || !/[0-9]/.test(next) || !/[^a-zA-Z0-9]/.test(next) || next !== confirmation)
          throw new Error('Use the demo password and matching 12–128 character values with upper and lower case, a number and a symbol.')
        // No credential or derived value is retained.
        await store.update(owner, record => activity(record, 'password_demo'))
      },
      async setMfaPreview(owner, enabled, signal) {
        check(owner, signal)
        if (typeof enabled !== 'boolean') throw new Error('Invalid preview setting.')
        await store.update(owner, record => { record.mfaPreview = enabled; activity(record, 'mfa_demo') })
      },
    },
    preferences: {
      async get(owner, signal) { check(owner, signal); return store.read(owner).preferences },
      async update(owner, input, signal) {
        check(owner, signal)
        if (input.language !== 'en' || !zones.includes(input.timeZone) || !['medium', 'iso'].includes(input.dateFormat) ||
          !['en-US', 'en-GB'].includes(input.numberFormat) || typeof input.promotionalInApp !== 'boolean') throw new Error('Invalid preferences.')
        await store.update(owner, record => {
          const periods = record.preferences.promotionMutePeriods
          if (input.promotionalInApp !== record.preferences.promotionalInApp) {
            const at = new Date().toISOString()
            if (!input.promotionalInApp) periods.push({ from: at })
            else if (periods.length && !periods.at(-1)!.to) periods.at(-1)!.to = at
          }
          record.preferences = { language: 'en', timeZone: input.timeZone, dateFormat: input.dateFormat,
            numberFormat: input.numberFormat, promotionalInApp: input.promotionalInApp, promotionMutePeriods: periods } satisfies DisplayPreferences
          activity(record, 'preferences')
        })
      },
    },
  } satisfies import('./model').ClientWorkspaceService
}
