import { displayDate, useWorkspaceAction, useWorkspaceData } from './workspaceHooks'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Headset, LifeBuoy, MessageSquare, Search } from 'lucide-react'
import { SiteLink } from '../../components/ui/SiteLink'
import { visit } from '../../routing'
import { helpArticles } from './knowledge'
import { supportCategories, ticketStatuses, ticketStatusLabels, type SupportCategory, type TicketStatus } from './model'
import { ActionFeedback, WorkspaceHeading, WorkspaceLoading, WorkspacePanel, type WorkspaceProps } from './shared'
import './workspace.css'

const root = '/client/support'
const categoryName = (id: SupportCategory) => supportCategories.find(([key]) => key === id)?.[1] ?? id
const go = (path: string) => visit(new URL(path, location.origin))
function SupportNav() {
  return <nav className="workspace-tabs" aria-label="Support navigation">
    <SiteLink href={root} aria-current={location.pathname === root ? 'page' : undefined}>Support Center</SiteLink><SiteLink href={root + '/tickets'} aria-current={location.pathname === root + '/tickets' ? 'page' : undefined}>My tickets</SiteLink>
    <SiteLink href={root + '/tickets/new'} aria-current={location.pathname === root + '/tickets/new' ? 'page' : undefined}>Create ticket</SiteLink></nav>
}
function HelpCenter({ owner, service, revision }: WorkspaceProps) {
  const [search, setSearch] = useState(''), [category, setCategory] = useState<SupportCategory | ''>('')
  const load = useCallback((signal: AbortSignal) => service.support.list(owner, {}, signal), [owner, service])
  const { state } = useWorkspaceData(load, revision)
  const matches = helpArticles.filter(a => (!category || a.categories.includes(category)) &&
    (a.question + ' ' + a.answer).toLowerCase().includes(search.trim().toLowerCase()))
  return <div className="workspace-page"><WorkspaceHeading title="Support Center" description="Find guidance or manage your demonstration support requests." />
    <SupportNav />
    <WorkspacePanel className="workspace-help-search"><label>Search help articles
      <span className="workspace-search"><Search size={18} aria-hidden="true" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search questions and guidance" /></span></label></WorkspacePanel>
    <section><h2>Help categories</h2><div className="workspace-categories">
      {supportCategories.map(([id, label]) => <button className={category === id ? 'selected' : ''} aria-pressed={category === id} key={id}
        onClick={() => setCategory(category === id ? '' : id)}><LifeBuoy size={17} aria-hidden="true" />{label}</button>)}
    </div></section>
    <WorkspacePanel><div className="workspace-section-title"><h2>Help articles and FAQs</h2>
      {category && <button onClick={() => setCategory('')}>Clear category</button>}</div>
      {matches.length ? matches.map(a => <details className="workspace-faq" key={a.id}><summary>{a.question}</summary><p>{a.answer}</p>
        <SiteLink href={root + '/articles/' + a.id}>Open article <ArrowRight size={14} /></SiteLink></details>)
        : <p>No matching articles. Try another search or create a support ticket.</p>}
    </WorkspacePanel>
    <WorkspacePanel><div className="workspace-section-title"><h2>Recent support activity</h2><SiteLink href={root + '/tickets'}>View tickets</SiteLink></div>
      {state.status === 'success' ? state.data.items.length ? <ul className="workspace-simple-list">{state.data.items.slice(0, 3).map(t =>
        <li key={t.id}><SiteLink href={root + '/tickets/' + t.id}>{t.subject}</SiteLink><span>{ticketStatusLabels[t.status]}</span></li>)}</ul>
        : <p>No support tickets yet.</p> : <p role="status">Loading support activity…</p>}
    </WorkspacePanel>
    <div className="workspace-actions"><SiteLink className="workspace-primary" href={root + '/tickets/new'}><Headset size={17} /> Create support ticket</SiteLink>
      <SiteLink href="/company/help-center">Public Help Centre</SiteLink><SiteLink href="/company/contact-us">Contact Us</SiteLink></div>
    <p className="workspace-note">Support tickets are local demonstrations. Live support availability and contact details require confirmation.</p>
  </div>
}
function TicketList({ owner, service, revision, preferences }: WorkspaceProps) {
  const [search, setSearch] = useState(''), [category, setCategory] = useState<SupportCategory | ''>('')
  const [status, setStatus] = useState<TicketStatus | ''>(''), [page, setPage] = useState(1)
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const load = useCallback((signal: AbortSignal) => service.support.list(owner, {
    search, category: category || undefined, status: status || undefined, page, sort,
  }, signal), [owner, service, search, category, status, page, sort])
  const { state, retry } = useWorkspaceData(load, revision)
  return <div className="workspace-page"><WorkspaceHeading title="My support tickets" description="Review your demonstration ticket history." />
    <SupportNav /><WorkspacePanel><div className="workspace-fields">
      <label>Search tickets<input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} /></label>
      <label>Category<select value={category} onChange={e => { setCategory(e.target.value as SupportCategory | ''); setPage(1) }}>
        <option value="">All categories</option>{supportCategories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Status<select value={status} onChange={e => { setStatus(e.target.value as TicketStatus | ''); setPage(1) }}>
        <option value="">All statuses</option>{ticketStatuses.map(s => <option key={s} value={s}>{ticketStatusLabels[s]}</option>)}</select></label>
      <label>Sort<select value={sort} onChange={e => { setSort(e.target.value as typeof sort); setPage(1) }}>
        <option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
    </div></WorkspacePanel><WorkspacePanel>
      {state.status !== 'success' ? <WorkspaceLoading status={state.status} retry={retry} /> : state.data.items.length ? <>
        <ul className="workspace-simple-list">{state.data.items.map(t => <li key={t.id}><div>
          <small>{t.reference} · {categoryName(t.category)}</small><SiteLink href={root + '/tickets/' + t.id}>{t.subject}</SiteLink>
          <small>Updated {displayDate(t.updatedAt, preferences)}</small></div><span>{ticketStatusLabels[t.status]}
            {t.messages.some(m => m.author === 'support' && !t.seenSupportIds.includes(m.id)) && ' · New reply'}</span></li>)}</ul>
        <div className="workspace-actions"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span>Page {state.data.page} of {state.data.pages}</span><button disabled={page >= state.data.pages} onClick={() => setPage(p => p + 1)}>Next</button></div>
      </> : <p>No tickets match these filters.</p>}
    </WorkspacePanel></div>
}
function NewTicket({ owner, service, revision }: WorkspaceProps) {
  const [subject, setSubject] = useState(''), [description, setDescription] = useState('')
  const [category, setCategory] = useState<SupportCategory>('general'), [related, setRelated] = useState('')
  const key = useRef(crypto.randomUUID()), action = useWorkspaceAction()
  const load = useCallback((signal: AbortSignal) => service.support.related(owner, signal), [owner, service])
  const { state } = useWorkspaceData(load, revision)
  const items = state.status === 'success' ? state.data : []
  function submit() {
    void action.run(async () => {
      const target = items.find(x => x.kind + '|' + (x.id ?? '') === related)
      const ticket = await service.support.create(owner, { subject, description, category,
        related: target ? { kind: target.kind, id: target.id } : undefined }, key.current, new AbortController().signal)
      go(root + '/tickets/' + ticket.id + '?created=1')
    }, 'Ticket created.')
  }
  return <div className="workspace-page"><WorkspaceHeading title="Create support ticket" description="Describe the issue using synthetic information only." />
    <SupportNav /><WorkspacePanel><form className="workspace-form" onSubmit={e => { e.preventDefault(); submit() }}>
      <label>Subject<input required minLength={5} maxLength={100} value={subject} onChange={e => setSubject(e.target.value)} /></label>
      <label>Support category<select value={category} onChange={e => setCategory(e.target.value as SupportCategory)}>
        {supportCategories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Related item (optional)<select value={related} onChange={e => setRelated(e.target.value)} disabled={state.status !== 'success'}>
        <option value="">No related item</option>{items.map(x => <option key={x.kind + '|' + x.id} value={x.kind + '|' + (x.id ?? '')}>{x.label}</option>)}</select></label>
      <label>Description<textarea required minLength={10} maxLength={2000} rows={6} value={description} onChange={e => setDescription(e.target.value)} />
        <small>Do not include passwords, identity documents or payment credentials.</small></label>
      <div className="workspace-actions"><button className="workspace-primary" disabled={action.busy}>{action.busy ? 'Submitting…' : 'Submit ticket'}</button>
        <SiteLink href={root + '/tickets'}>Cancel</SiteLink></div><ActionFeedback text={action.feedback} />
    </form></WorkspacePanel></div>
}
function TicketDetail({ owner, service, revision, path, preferences }: WorkspaceProps) {
  const id = path.split('/').at(-1) ?? ''
  const load = useCallback((signal: AbortSignal) => service.support.detail(owner, id, signal), [owner, service, id])
  const { state, retry } = useWorkspaceData(load, revision)
  const [reply, setReply] = useState(''), key = useRef(crypto.randomUUID()), action = useWorkspaceAction()
  const ticket = state.status === 'success' ? state.data : null
  useEffect(() => {
    if (ticket?.messages.some(m => m.author === 'support' && !ticket.seenSupportIds.includes(m.id)))
      void service.support.markSeen(owner, id, new AbortController().signal).catch(() => {})
  }, [ticket, owner, id, service])
  function send() {
    void action.run(async () => {
      await service.support.reply(owner, id, reply, key.current, new AbortController().signal)
      setReply(''); key.current = crypto.randomUUID()
    }, 'Reply saved to the demonstration ticket.')
  }
  if (state.status !== 'success') return <WorkspaceLoading status={state.status} retry={retry} />
  if (!ticket) return <WorkspacePanel><h1>Ticket unavailable</h1><SiteLink href={root + '/tickets'}>Back to tickets</SiteLink></WorkspacePanel>
  return <div className="workspace-page"><SiteLink className="workspace-back" href={root + '/tickets'}><ArrowLeft size={16} /> Back to tickets</SiteLink>
    <WorkspaceHeading title={ticket.subject} description={ticket.reference + ' · ' + categoryName(ticket.category)} />
    {new URLSearchParams(location.search).has('created') && <p className="workspace-feedback" role="status">Demonstration ticket created successfully.</p>}
    <WorkspacePanel><div className="workspace-section-title"><h2>Conversation</h2><span className="workspace-status">{ticketStatusLabels[ticket.status]}</span></div>
      <div className="workspace-thread">{ticket.messages.map(m => <article key={m.id} className={m.author === 'client' ? 'client-message' : ''}>
        <strong>{m.author === 'client' ? 'You' : 'Demo support'}</strong><time dateTime={m.at}>{displayDate(m.at, preferences)}</time><p>{m.text}</p></article>)}</div>
      {ticket.status !== 'closed' ? <form className="workspace-form" onSubmit={e => { e.preventDefault(); send() }}>
        <label>Your reply<textarea required maxLength={2000} rows={4} value={reply} onChange={e => setReply(e.target.value)} /></label>
        <button className="workspace-primary" disabled={action.busy || !reply.trim()}>{action.busy ? 'Sending…' : 'Send reply'}</button>
        <ActionFeedback text={action.feedback} /></form> : <p>This ticket is closed and cannot receive replies.</p>}
    </WorkspacePanel>
    <WorkspacePanel><h2>Status history</h2><ul className="workspace-simple-list">{ticket.history.map((h, i) =>
      <li key={i}><span>{ticketStatusLabels[h.status]}</span><time dateTime={h.at}>{displayDate(h.at, preferences)}</time></li>)}</ul>
      {ticket.related && <p>Related reference · {ticket.related.kind} {ticket.related.id}</p>}</WorkspacePanel>
  </div>
}
export default function SupportPages(props: WorkspaceProps) {
  const load = useCallback((signal: AbortSignal) => props.service.preferences.get(props.owner, signal), [props.service, props.owner])
  const { state } = useWorkspaceData(load, props.revision)
  return <SupportContent {...props} preferences={state.status === 'success' ? state.data : undefined} />
}
function SupportContent(props: WorkspaceProps) {
  const { path } = props
  if (path === root) return <HelpCenter {...props} />
  if (path === root + '/tickets') return <TicketList {...props} />
  if (path === root + '/tickets/new') return <NewTicket {...props} />
  if (/^\/client\/support\/tickets\/[^/]+$/.test(path)) return <TicketDetail {...props} />
  const article = helpArticles.find(a => path === root + '/articles/' + a.id)
  return <div className="workspace-page"><SiteLink className="workspace-back" href={root}><ArrowLeft size={16} /> Back to Support Center</SiteLink>
    <WorkspacePanel><BookOpen size={22} /><h1>{article?.question ?? 'Article unavailable'}</h1><p>{article?.answer ?? 'This article is unavailable.'}</p>
      {article?.links?.map(l => <SiteLink key={l.href} href={l.href}>{l.label}</SiteLink>)}
      <SiteLink href={root + '/tickets/new'}><MessageSquare size={16} /> Create support ticket</SiteLink></WorkspacePanel></div>
}
