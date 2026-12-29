import { useCallback, useState } from 'react'
import { ArrowRight, Bell, Check, CircleAlert, CircleDollarSign, Gift, Headset, Megaphone, ShieldCheck, UserRound, Wallet, Handshake, Monitor } from 'lucide-react'
import { SiteLink } from '../../components/ui/SiteLink'
import { PortalMenu } from '../PortalMenu'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { transactionDate } from '../format'
import { categoryLabels, type Notice, type NoticeCategory } from './model'
import { useNotificationCenter } from './context'
import { noticeHref } from './presentation'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import './notifications.css'

const noticeIcons = { accounts: CircleDollarSign, verification: ShieldCheck, funds: Wallet, partner: Handshake,
  promotions: Gift, security: UserRound, support: Headset, platform: Monitor, announcements: Megaphone }
export function NoticeIcon({ category }: { category: NoticeCategory }) {
  const Icon = noticeIcons[category]
  return <span className="notice-icon"><Icon size={19} strokeWidth={1.7} aria-hidden="true" /></span>
}
export function NoticeState({ read }: { read: boolean }) {
  return <span className={'notice-state ' + (read ? 'is-read' : 'is-unread')}>
    {read ? <Check size={12} aria-hidden="true" /> : <i aria-hidden="true" />}{read ? 'Read' : 'Unread'}
  </span>
}
const targetLabels: Record<NonNullable<Notice['target']>['kind'], string> = {
  account: 'View account details', verification: 'View KYC verification', deposit: 'View deposit details',
  withdrawal: 'View withdrawal details', transfer: 'View transfer details', commission: 'View commission',
  referrals: 'View referrals', affiliate: 'View affiliate', partner: 'Review status', participation: 'View participation',
  transactions: 'View transaction history',
  support: 'View support ticket',
}
function NoticeDestination({ notice }: { notice: Notice }) {
  const { service, owner, setRead } = useNotificationCenter()
  const target = notice.target
  const load = useCallback((signal: AbortSignal) => target ? service.destination(owner, target, signal) : Promise.resolve(null), [service, owner, target])
  const { state } = usePortalResource(load)
  return target && state.status === 'success' && state.data ? <SiteLink className="notice-target-link" href={state.data}
    onClick={() => { if (!notice.read) void setRead(notice.id, true) }}>{targetLabels[target.kind]}</SiteLink> : null
}
export function NoticeHeader() {
  const { state, busy, markAll, setRead, retry, feedback } = useNotificationCenter()
  const [open, setOpen] = useState(false)
  const count = state.status === 'success' ? state.data.unread : 0
  return <PortalMenu className="notice-menu" label={count ? 'Notifications, unread' : 'Notifications'}
    description={count + ' unread notifications'} closeOnAction={false} onOpenChange={setOpen}
    trigger={<><Bell size={19} aria-hidden="true" />{count > 0 && <span className="notice-badge" aria-hidden="true" data-count={count > 99 ? '99+' : count} />}</>}>
    <div className="notice-menu-heading"><div><strong>Notifications</strong><small>{count} unread</small></div>
      <button type="button" disabled={!count || busy} onClick={() => void markAll()}>Mark all as read</button></div>
    {state.status === 'error' ? <div><p>Notifications could not be loaded.</p><button onClick={retry}>Retry</button></div>
      : state.status === 'loading' ? <p role="status">Loading notifications…</p>
      : state.data.recent.length ? <ul className="notice-menu-list portal-notice-list">{state.data.recent.map((n, index) => <li key={n.id}>
        <NoticeIcon category={n.category} /><div><SiteLink href={noticeHref(n)} onClick={() => { if (!n.read) void setRead(n.id, true) }}>{n.title}</SiteLink>
          <small>{transactionDate(n.at)}</small><NoticeState read={n.read} />{open && n.target &&
            state.data.recent.findIndex(item => item.target?.kind === n.target?.kind && item.target?.id === n.target?.id) === index && <NoticeDestination notice={n} />}</div>
        {!n.read && <button className="notice-mini-action" type="button" disabled={busy} aria-label={'Mark ' + n.title + ' as read'} onClick={() => void setRead(n.id, true)}><Check size={16} /></button>}
      </li>)}</ul> : <p className="notice-empty">You’re all caught up.</p>}
    {feedback && <p className="notice-feedback" role="status">{feedback}</p>}
    <SiteLink className="notice-menu-footer" href="/client/notifications">View all notifications <ArrowRight size={15} aria-hidden="true" /></SiteLink>
  </PortalMenu>
}
export function NotificationPreview() {
  const { state, retry, setRead } = useNotificationCenter()
  return <GlassPanel className="portal-panel notice-preview" interactive={false}>
    <div className="portal-panel-heading"><h2>Recent Notifications</h2><SiteLink href="/client/notifications">View all <ArrowRight size={15} aria-hidden="true" /></SiteLink></div>
    {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} /> : state.data.recent.length
      ? <ul>{state.data.recent.slice(0, 3).map(n => <li key={n.id}><NoticeIcon category={n.category} /><div>
        <SiteLink href={noticeHref(n)} onClick={() => { if (!n.read) void setRead(n.id, true) }}>{n.title}</SiteLink>
        <small>{categoryLabels[n.category]} · {transactionDate(n.at)}</small></div><NoticeState read={n.read} />
      </li>)}</ul> : <p className="notice-empty">You’re all caught up.</p>}
    <SiteLink className="notice-announcements-link" href="/client/announcements"><Megaphone size={15} aria-hidden="true" /> Platform announcements <ArrowRight size={14} aria-hidden="true" /></SiteLink>
  </GlassPanel>
}
export function PriorityMark({ priority }: { priority: Notice['priority'] }) {
  return priority === 'general' ? null : <span className={'notice-priority ' + priority}><CircleAlert size={13} aria-hidden="true" />{priority === 'important' ? 'Important' : 'Critical'}</span>
}
