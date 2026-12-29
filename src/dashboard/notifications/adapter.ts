import { mockAccountRepository } from '../mockAccountRepository'
import { mockFinancialRepository } from '../mockFinancialRepository'
import { mockVerificationRepository } from '../mockVerification'
import { statusLabels } from '../kycConfig'
import type { PortalNotification, PortalServices } from '../domain'
import { createNotificationService, notificationEvent } from './service'
import type { Notice, NoticeTarget, NoticeCategory } from './model'
import { verificationEventId } from './eventIds'

function normalize(n: PortalNotification): Notice {
  const href = n.href ?? ''
  const match = (pattern: RegExp) => href.match(pattern)?.[1]
  let category: NoticeCategory = 'platform', target: NoticeTarget | undefined
  const deposit = match(/^\/client\/funds\/deposit\/([a-zA-Z0-9_-]+)$/)
  const withdrawal = match(/^\/client\/funds\/withdraw\/([a-zA-Z0-9_-]+)$/)
  const transfer = match(/^\/client\/funds\/transfer\/([a-zA-Z0-9_-]+)$/)
  const commission = match(/^\/client\/partner\/commission-history\/([a-zA-Z0-9_-]+)$/)
  const affiliate = match(/^\/client\/partner\/sub-affiliates\/([a-zA-Z0-9_-]+)$/)
  const participation = match(/^\/client\/promotions\/participation\/([a-zA-Z0-9_-]+)$/)
  if (deposit) { category = 'funds'; target = { kind: 'deposit', id: deposit } }
  else if (withdrawal) { category = 'funds'; target = { kind: 'withdrawal', id: withdrawal } }
  else if (transfer) { category = 'funds'; target = { kind: 'transfer', id: transfer } }
  else if (commission) { category = 'partner'; target = { kind: 'commission', id: commission } }
  else if (affiliate) { category = 'partner'; target = { kind: 'affiliate', id: affiliate } }
  else if (participation) { category = 'promotions'; target = { kind: 'participation', id: participation } }
  else if (href === '/client/partner/referred-clients') { category = 'partner'; target = { kind: 'referrals' } }
  else if (href === '/client/partner/dashboard') { category = 'partner'; target = { kind: 'partner' } }
  else if (n.id.startsWith('kyc-')) { category = 'verification'; target = { kind: 'verification' } }
  else if (n.id === 'notice-001') { category = 'funds'; target = { kind: 'transactions', id: 'tx-003' } }
  return { id: n.id, sourceEventId: n.id, title: n.title, message: n.description, at: n.at,
    read: n.read, category, priority: 'general', target }
}

export function createNotificationAdapter(services: () => PortalServices, authorized: (id: string) => boolean) {
  return createNotificationService({
    authorized,
    async legacy(owner, signal) {
      const page = await services().dashboard.notifications(owner, signal)
      const latestVerificationIds = new Map(mockVerificationRepository.read(owner).requests.flatMap(r => {
        const index = r.history.length - 1
        return index < 0 ? [] : [[r.id + '-' + r.history[index].status, verificationEventId(r.id, r.history, index)] as const]
      }))
      return page.items.map(n => {
        const notice = normalize(n)
        const id = latestVerificationIds.get(n.id) ?? n.id
        return { ...notice, id, sourceEventId: id }
      })
    },
    async workspace(owner, signal) {
      const workspace = services().workspace
      const [preferences, support] = await Promise.all([
        workspace.preferences.get(owner, signal).catch(() => null),
        workspace.support.notices(owner, signal).catch(() => null),
      ])
      signal.throwIfAborted()
      const notices: Notice[] = (support ?? []).map((n) => ({
        id: n.id, sourceEventId: n.id, title: n.title, message: 'A demonstration support ticket was updated.',
        at: n.at, category: 'support', priority: 'general', read: false, target: { kind: 'support', id: n.ticketId },
      }))
      return {
        notices, unavailable: preferences === null || support === null,
        promotionAllowed: (at) => preferences !== null && !preferences.promotionMutePeriods.some(p =>
          at >= p.from && (!p.to || at < p.to)),
      }
    },
    async events(owner, signal) {
      signal.throwIfAborted()
      const events: Notice[] = []
      const add = (id: string, title: string, message: string, at: string, category: NoticeCategory, target: NoticeTarget) =>
        events.push({ id, sourceEventId: id, title, message, at, category, priority: 'general', read: false, target })
      for (const request of mockAccountRepository.read(owner)) {
        add(request.id + '-created', 'Trading account request', 'Your simulated account request was recorded.',
          request.createdAt, 'accounts', { kind: 'account', id: 'sim-' + request.idempotencyKey })
      }
      // Earlier lifecycle entries remain historical even when the latest status changes.
      for (const r of mockVerificationRepository.read(owner).requests) {
        r.history.slice(0, -1).forEach((h, i) => add(verificationEventId(r.id, r.history, i), 'Verification · ' + statusLabels[h.status],
          'Your simulated verification request was updated.', h.at, 'verification', { kind: 'verification' }))
      }
      const book = mockFinancialRepository.read(owner)
      for (const r of book.deposits) r.history.slice(0, -1).forEach((h) =>
        add(r.id + '-' + h.status, 'Deposit · ' + h.status, 'Your simulated deposit request was updated.', h.at, 'funds', { kind: 'deposit', id: r.id }))
      for (const r of book.withdrawals) r.history.slice(0, -1).forEach((h, i) =>
        add(r.id + '-' + (i + 1), 'Withdrawal · ' + h.status.replaceAll('_', ' '), 'Your simulated withdrawal request was updated.', h.at, 'funds', { kind: 'withdrawal', id: r.id }))
      for (const r of book.transfers) r.history.slice(0, -1).forEach((h) =>
        add(r.id + '-' + h.status, 'Internal transfer · ' + h.status, 'Your simulated transfer was updated.', h.at, 'funds', { kind: 'transfer', id: r.id }))
      return events
    },
    async resolve(owner, target, signal) {
      signal.throwIfAborted()
      const s = services(), id = target.id
      switch (target.kind) {
        case 'support': return !!id && !!await s.workspace.support.detail(owner, id, signal)
        case 'account': return !!id && !!await s.accounts.detail(owner, id, signal)
        case 'verification': await s.verification.current(owner, signal); return true
        case 'deposit': return !!id && !!await s.deposits.detail(owner, id, signal)
        case 'withdrawal': return !!id && !!await s.withdrawals.detail(owner, id, signal)
        case 'transfer': return !!id && !!await s.transfers.detail(owner, id, signal)
        case 'participation': return !!id && !!await s.promotions.participation(owner, id, signal)
        case 'transactions': return id ? (await s.history.detail(owner, id, signal)) !== null : true
        case 'commission': case 'affiliate': case 'referrals': case 'partner': {
          const p = await s.partner.read(owner, signal)
          return target.kind === 'commission' ? p.commissions.some(c => c.id === id)
            : target.kind === 'affiliate' ? p.network.some(a => a.id === id) : true
        }
        default: return false
      }
    },
  }, { notify: () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(notificationEvent)) } })
}
