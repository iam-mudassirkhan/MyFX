import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({ resolve(s, c, next) {
  try { return next(s, c) } catch (e) {
    if (s.startsWith('.') && !s.endsWith('.ts')) return next(s + '.ts', c)
    throw e
  }
} })
const { createNotificationService, targetPath, notificationPrefix } = await import('../src/dashboard/notifications/service.ts')
const { visibleAnnouncement, demoAnnouncements } = await import('../src/dashboard/notifications/announcements.ts')
const { verificationEventId } = await import('../src/dashboard/notifications/eventIds.ts')
const verificationHistory = [{ status: 'pending_review' }, { status: 'additional_information' }, { status: 'pending_review' }]
assert.deepEqual(verificationHistory.map((_, i) => verificationEventId('kyc-example', verificationHistory, i)),
  ['kyc-example-pending_review', 'kyc-example-additional_information', 'kyc-example-pending_review-event-2'])
const signal = new AbortController().signal
const now = Date.parse('2026-12-25T12:00:00Z')
const values = new Map()
let changes = 0, fail = false
const storage = () => ({ getItem: key => values.get(key) ?? null,
  setItem: (key, value) => { if (fail) throw Error('Storage unavailable'); values.set(key, value) } })
const notice = (id, category = 'funds', read = false) => ({ id, sourceEventId: id, category, read,
  title: 'Event ' + id, message: 'Historical message', at: '2025-01-29T10:00:00Z', priority: 'general' })
const deps = {
  authorized: owner => ['a', 'b'].includes(owner),
  legacy: async owner => owner === 'a' ? [notice('old', 'platform', true), notice('duplicate')] : [],
  events: async owner => owner === 'a' ? [notice('duplicate'), notice('new'), notice('third', 'accounts')] : [],
  resolve: async (owner, target) => owner === 'a' && target.kind === 'account' && target.id === 'owned',
}
const opts = { storage, now: () => now, notify: () => changes++ }
const service = createNotificationService(deps, opts)
assert.equal(visibleAnnouncement(demoAnnouncements[0], now), true)
assert.equal(visibleAnnouncement(demoAnnouncements[2], now), false)
assert.equal(visibleAnnouncement({ ...demoAnnouncements[2], publishedAt: '2025-01-01T00:00:00Z', startsAt: '2025-01-01T00:00:00Z', endsAt: '2030-01-01T00:00:00Z' }, now), true)
assert.equal(visibleAnnouncement({ ...demoAnnouncements[0], state: 'withdrawn' }, now), false)
assert.equal(visibleAnnouncement({ ...demoAnnouncements[0], state: 'draft' }, now), false)
assert.equal(visibleAnnouncement({ ...demoAnnouncements[0], endsAt: '2026-01-01T00:00:00Z' }, now), false)
assert.equal(visibleAnnouncement({ ...demoAnnouncements[0], audience: 'partners' }, now), false)
assert.equal(visibleAnnouncement(demoAnnouncements[3], now), false)
await assert.rejects(service.summary('intruder', signal))
let summary = await service.summary('a', signal)
assert.equal(summary.total, 6)
assert.equal(summary.unread, 5)
assert.equal((await service.list('a', { category: 'funds', size: 1, page: 2 }, signal)).items.length, 1)
assert.equal((await service.list('a', { search: 'Historical', read: 'unread', sort: 'oldest' }, signal)).total, 3)
assert.equal((await service.list('a', { announcementsOnly: true }, signal)).total, 2)
assert.equal((await service.list('a', { from: '2026-01-01' }, signal)).total, 0)
assert.equal(await service.announcement('a', 'staff-example', signal), null)
assert.equal(await service.announcement('a', 'scheduled-example', signal), null)
assert.equal(await service.detail('a', 'missing', signal), null)
await assert.rejects(service.setRead('a', 'missing', true, signal))
await service.setRead('a', 'new', true, signal)
await service.setRead('a', 'new', true, signal)
assert.equal(changes, 1)
assert.equal((await service.summary('a', signal)).unread, 4)
await service.setRead('a', 'announcement:dashboard-guide', true, signal)
assert.equal((await service.detail('b', 'announcement:dashboard-guide', signal)).read, false)
const reloaded = createNotificationService(deps, opts)
assert.equal((await reloaded.detail('a', 'new', signal)).read, true)
await reloaded.setRead('a', 'new', false, signal)
await reloaded.markAllRead('a', signal)
assert.equal((await service.summary('a', signal)).unread, 0)
assert.equal((await service.summary('b', signal)).unread, 2)
assert.equal(await service.destination('a', { kind: 'account', id: 'owned' }, signal), '/client/trading-accounts/owned')
assert.equal(await service.destination('a', { kind: 'account', id: 'foreign' }, signal), null)
assert.equal(targetPath({ kind: 'account', id: '../evil' }), null)
assert.equal(targetPath({ kind: 'account', id: 'javascript:alert(1)' }), null)
assert.equal(targetPath({ kind: 'https://evil.test' }), null)
fail = true
await assert.rejects(service.setRead('a', 'new', false, signal))
fail = false
assert.equal((await service.detail('a', 'new', signal)).read, true)
const key = notificationPrefix + 'a', saved = values.get(key)
values.set(key, JSON.stringify({ version: 1, owner: 'b', entries: [] }))
await assert.rejects(service.summary('a', signal))
values.set(key, saved)
const aborted = new AbortController(); aborted.abort()
await assert.rejects(service.summary('a', aborted.signal))
console.log('Notification lifecycle, filters, ownership, persistence, deduplication and safety passed.')

const browserStorage = installDemoBrowserStorage()
const { demoServices } = await import('../src/dashboard/demoServices.ts')
const { mockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { mockVerificationRepository } = await import('../src/dashboard/mockVerification.ts')
async function snapshot() {
  return JSON.stringify({ financial: mockFinancialRepository.read('demo-client'), kyc: mockVerificationRepository.read('demo-client'),
    accounts: await demoServices.accounts.list('demo-client', signal), summary: await demoServices.dashboard.summary('demo-client', signal),
    partner: await demoServices.partner.read('demo-client', signal), promotions: await demoServices.promotions.snapshot('demo-client', signal) })
}
const before = await snapshot()
const inbox = await demoServices.notifications.list('demo-client', { size: 50 }, signal)
assert.ok(inbox.items.some(n => n.id === 'notice-001' && n.category === 'funds'))
assert.ok(inbox.items.some(n => n.category === 'partner'))
await demoServices.notifications.markAllRead('demo-client', signal)
assert.equal(await snapshot(), before)
browserStorage.set('foxnance.demo-client-workspace.v1.demo-client', '{incomplete')
const degraded = await demoServices.notifications.list('demo-client', { size: 50 }, signal)
assert.equal(degraded.workspaceUnavailable, true)
assert.ok(degraded.items.some(n => n.id === 'notice-001' && n.read))
assert.ok(degraded.items.every(n => n.category !== 'promotions' && n.category !== 'support'))
browserStorage.delete('foxnance.demo-client-workspace.v1.demo-client')
assert.equal((await demoServices.notifications.summary('demo-client', signal)).workspaceUnavailable, undefined)
console.log('Shared domain and financial isolation passed.')
