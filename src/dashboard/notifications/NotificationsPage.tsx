import { useCallback, useDeferredValue, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { transactionDate } from '../format'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { useNotificationCenter } from './context'
import { categories, categoryLabels, priorityLabels, type Notice, type NoticeCategory, type NoticeQuery, type Priority } from './model'
import { NoticeIcon, NoticeState, PriorityMark } from './NotificationWidgets'
import { noticeHref } from './presentation'

function NoticeRow({ notice }: { notice: Notice }) {
  const { busy, setRead } = useNotificationCenter()
  return <li className={'notice-row ' + (!notice.read ? 'unread' : '')}>
    <NoticeIcon category={notice.category} />
    <div className="notice-row-copy"><div className="notice-meta"><span>{categoryLabels[notice.category]}</span><PriorityMark priority={notice.priority} /></div>
      <h3><SiteLink href={noticeHref(notice)} onClick={() => { if (!notice.read) void setRead(notice.id, true) }}>{notice.title}</SiteLink></h3>
      <p>{notice.message}</p><time dateTime={notice.at}>{transactionDate(notice.at)}</time></div>
    <div className="notice-row-actions"><NoticeState read={notice.read} />
      <button type="button" disabled={busy} onClick={() => void setRead(notice.id, !notice.read)}>{notice.read ? 'Mark unread' : 'Mark read'}</button></div>
  </li>
}
function Inbox({ announcements }: { announcements: boolean }) {
  const { service, owner, version, state, busy, markAll, feedback } = useNotificationCenter()
  const [search, setSearch] = useState('')
  const deferred = useDeferredValue(search)
  const [category, setCategory] = useState<NoticeCategory | ''>('')
  const [read, setRead] = useState<'read' | 'unread' | ''>('')
  const [priority, setPriority] = useState<Priority | ''>('')
  const [from, setFrom] = useState(''), [to, setTo] = useState('')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [page, setPage] = useState(1)
  const load = useCallback((signal: AbortSignal) => {
    const query: NoticeQuery = { search: deferred, category: announcements ? undefined : category || undefined,
      read: read || undefined, priority: priority || undefined, from, to, sort, page, size: 10, announcementsOnly: announcements }
    return service.list(owner, query, signal)
  }, [service, owner, deferred, category, read, priority, from, to, sort, page, announcements])
  const result = usePortalResource(load, version)
  function clear() { setSearch(''); setCategory(''); setRead(''); setPriority(''); setFrom(''); setTo(''); setSort('newest'); setPage(1) }
  return <div className="notice-page">
    <div className="notice-heading"><div><span className="notice-kicker">Client communications</span>
      <h1>{announcements ? 'Announcements' : 'Notification Center'}</h1>
      <p>{announcements ? 'Platform notices and updates for your client portal.' : 'Review account updates, activity and platform messages in one place.'}</p></div>
      {!announcements && <button className="notice-primary" type="button" disabled={busy || state.status !== 'success' || !state.data.unread} onClick={() => void markAll()}>Mark all as read</button>}
    </div>
    <nav className="notice-tabs" aria-label="Communication views">
      <SiteLink href="/client/notifications" aria-current={!announcements ? 'page' : undefined}>Notifications</SiteLink>
      <SiteLink href="/client/announcements" aria-current={announcements ? 'page' : undefined}>Announcements</SiteLink>
    </nav>
    {!announcements && state.status === 'success' && state.data.workspaceUnavailable &&
      <p className="notice-counts" role="status">Some workspace updates are temporarily unavailable.</p>}
    {state.status === 'success' && <p className="notice-counts">{state.data.total} total <span>·</span> {state.data.unread} unread <span>·</span> {state.data.important} priority</p>}
    <GlassPanel className="notice-filter-panel" interactive={false}>
      <div className="notice-filters">
        <label className="notice-search"><span>Search</span><div><Search size={16} aria-hidden="true" /><input value={search} placeholder="Search title or message" onChange={e => { setSearch(e.target.value); setPage(1) }} /></div></label>
        {!announcements && <label>Category<select aria-label="Category" value={category} onChange={e => { setCategory(e.target.value as NoticeCategory | ''); setPage(1) }}>
          <option value="">All categories</option>{categories.map(c => <option key={c} value={c}>{categoryLabels[c]}</option>)}</select></label>}
        <label>Read status<select aria-label="Read status" value={read} onChange={e => { setRead(e.target.value as typeof read); setPage(1) }}>
          <option value="">All statuses</option><option value="unread">Unread</option><option value="read">Read</option></select></label>
        <label>Priority<select aria-label="Priority" value={priority} onChange={e => { setPriority(e.target.value as Priority | ''); setPage(1) }}>
          <option value="">All priorities</option>{Object.entries(priorityLabels).map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
        <label>From (UTC)<input type="date" value={from} max={to || undefined} onChange={e => { setFrom(e.target.value); setPage(1) }} /></label>
        <label>To (UTC)<input type="date" value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setPage(1) }} /></label>
        <label>Sort<select aria-label="Sort" value={sort} onChange={e => { setSort(e.target.value as typeof sort); setPage(1) }}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
      </div>
      <button className="notice-clear" type="button" onClick={clear}>Clear filters</button>
    </GlassPanel>
    <GlassPanel className="notice-list-panel" interactive={false}>
      <div className="notice-list-heading"><h2>{announcements ? 'Published announcements' : 'Your notifications'}</h2>
        {result.state.status === 'success' && <small>{result.state.data.total} results</small>}</div>
      {result.state.status !== 'success' ? <ResourceStatus status={result.state.status} retry={result.retry} /> :
        result.state.data.items.length ? <ul className="notice-list">{result.state.data.items.map(n => <NoticeRow key={n.id} notice={n} />)}</ul>
          : <p className="notice-empty">No {announcements ? 'announcements' : 'notifications'} match these filters.</p>}
      {result.state.status === 'success' && result.state.data.pages > 1 && <div className="notice-pagination">
        <button type="button" disabled={result.state.data.page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16} /> Previous</button>
        <span>Page {result.state.data.page} of {result.state.data.pages}</span>
        <button type="button" disabled={result.state.data.page >= result.state.data.pages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight size={16} /></button>
      </div>}
    </GlassPanel>
    {feedback && <p className="notice-feedback" role="status">{feedback}</p>}
    {announcements && <p className="portal-footnote">Announcements shown here are synthetic demonstration content.</p>}
  </div>
}
function Detail({ id, announcement }: { id: string; announcement: boolean }) {
  const { service, owner, version, busy, setRead, feedback } = useNotificationCenter()
  const load = useCallback(async (signal: AbortSignal) => {
    const notice = await service.detail(owner, announcement ? 'announcement:' + id : id, signal)
    if (!notice) return null
    const content = announcement ? await service.announcement(owner, id, signal) : null
    const destination = notice.target ? await service.destination(owner, notice.target, signal) : null
    return { notice, content, destination }
  }, [service, owner, id, announcement])
  const result = usePortalResource(load, version)
  if (result.state.status !== 'success') return <ResourceStatus status={result.state.status} retry={result.retry} />
  const data = result.state.data
  if (!data || (announcement && !data.content)) return <GlassPanel className="notice-detail" interactive={false}>
    <h1>Message unavailable</h1><p>This message may have expired or may be unavailable to your profile.</p>
    <SiteLink href={announcement ? '/client/announcements' : '/client/notifications'}>Back to messages</SiteLink>
  </GlassPanel>
  const { notice, content, destination } = data
  return <div className="notice-page">
    <SiteLink className="notice-back" href={announcement ? '/client/announcements' : '/client/notifications'}><ArrowLeft size={16} /> Back to {announcement ? 'announcements' : 'notifications'}</SiteLink>
    <GlassPanel className="notice-detail" interactive={false}>
      <div className="notice-meta"><NoticeIcon category={notice.category} /><span>{content?.category ?? categoryLabels[notice.category]}</span>
        <PriorityMark priority={notice.priority} /><NoticeState read={notice.read} /></div>
      <h1>{notice.title}</h1><time dateTime={notice.at}>{transactionDate(notice.at)}</time>
      <p className="notice-message">{content?.message ?? notice.message}</p>
      {content && <p className="notice-validity">Valid from {transactionDate(content.startsAt)} until {transactionDate(content.endsAt)}.</p>}
      {!announcement && <p className="notice-validity">Reference · {notice.sourceEventId}</p>}
      {notice.target && !destination && <p className="notice-validity">The related item is currently unavailable.</p>}
      <div className="notice-detail-actions">
        <button type="button" disabled={busy} onClick={() => void setRead(notice.id, !notice.read)}>{notice.read ? 'Mark unread' : 'Mark read'}</button>
        {destination && <SiteLink className="notice-primary" href={destination}>View related item <ArrowRight size={16} /></SiteLink>}
      </div>
      {feedback && <p className="notice-feedback" role="status">{feedback}</p>}
    </GlassPanel>
  </div>
}
export default function NotificationsPage({ path }: { path: string }) {
  const announcement = path === '/client/announcements' || path.startsWith('/client/announcements/')
  const root = announcement ? '/client/announcements' : '/client/notifications'
  if (path === root) return <Inbox key={root} announcements={announcement} />
  let id = ''
  try { id = decodeURIComponent(path.slice(root.length + 1)) } catch { /* invalid path */ }
  return <Detail key={path} id={id} announcement={announcement} />
}
