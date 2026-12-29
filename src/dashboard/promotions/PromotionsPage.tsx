import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, Clock3, Copy, Gift, Info, Layers3, Link2, Search, ShieldCheck, Trophy, Users } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { useCardTilt } from '../../hooks/useCardTilt'
import { transactionDate } from '../format'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { eligibilityLabels, participationLabels, type Campaign, type CampaignView, type Participation, type PromotionService, type PromotionSnapshot } from './model'
import { TrophyArtwork } from './TrophyArtwork'
import './promotions.css'

const root = '/client/promotions'
const bonuses = root + '/my-bonuses'
const icons = { gift: Gift, trophy: Trophy, partner: Users, calendar: CalendarDays }
const categories = ['All categories', 'Welcome', 'Loyalty', 'Partner', 'Seasonal']
const filters = ['All promotions', 'Available', 'Participating', 'Completed', 'Expired'] as const
type Filter = typeof filters[number]
const date = (s: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(s))
const campaignPath = (id: string) => root + '/' + encodeURIComponent(id)
const participationPath = (id: string) => root + '/participation/' + encodeURIComponent(id)

function GiftArtwork() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const paint = (name: string) => 'url(#' + uid + name + ')'
  return <svg className="promo-gift-art" viewBox="0 0 300 230" aria-hidden="true">
    <defs>
      <linearGradient id={uid + "gift-face"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b3b9c1"/><stop offset=".18" stopColor="#555b64"/><stop offset=".48" stopColor="#202329"/><stop offset=".78" stopColor="#5b6069"/><stop offset="1" stopColor="#17191e"/></linearGradient>
      <linearGradient id={uid + "gift-side"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#707783"/><stop offset=".35" stopColor="#252830"/><stop offset="1" stopColor="#101116"/></linearGradient>
      <linearGradient id={uid + "gift-red"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ff8590"/><stop offset=".25" stopColor="#e82340"/><stop offset=".6" stopColor="#a50020"/><stop offset="1" stopColor="#5c0012"/></linearGradient>
      <radialGradient id={uid + "gift-shadow"}><stop stopColor="#ed1f37" stopOpacity=".32"/><stop offset="1" stopColor="#ed1f37" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="152" cy="207" rx="125" ry="17" fill={paint("gift-shadow")}/>
    <path d="M54 91 177 108 177 197 54 175Z" fill={paint("gift-face")} stroke="#858b95" strokeWidth="1.2"/>
    <path d="m177 108 72-35v88l-72 36Z" fill={paint("gift-side")} stroke="#6c727c" strokeWidth="1.2"/>
    <path d="m48 72 72-34 135 18-78 37Z" fill={paint("gift-face")} stroke="#a1a6af" strokeWidth="1.2"/>
    <path d="m48 72 129 21v24L48 95Z" fill={paint("gift-face")} stroke="#898e98"/>
    <path d="m177 93 78-37v23l-78 38Z" fill={paint("gift-side")} stroke="#727782"/>
    <path d="m99 80 19 3v103l-19-3Z" fill={paint("gift-red")}/>
    <path d="m99 80 73-36 20 3-74 36Z" fill={paint("gift-red")}/>
    <path d="m207 78 15-7v108l-15 7Z" fill={paint("gift-red")}/>
    <path d="m69 59 133 20 17-8L85 51Z" fill={paint("gift-red")}/>
    <path d="M143 57C112 55 90 39 100 27c10-12 37 7 46 27-4-23 5-42 20-40 17 3 9 25-18 42Z" fill="none" stroke={paint("gift-red")} strokeWidth="9" strokeLinejoin="round"/>
    <path d="m136 54 18 2 4 10-20-2Z" fill={paint("gift-red")} stroke="#f8596b"/>
    <path d="m55 98 118 20M181 119l64-31" fill="none" stroke="#fff" strokeOpacity=".22"/>
  </svg>
}
function Art({ campaign, large = false }: { campaign: Campaign; large?: boolean }) {
  const Icon = icons[campaign.artwork]
  return <div className={'promo-art' + (large ? ' promo-art-large' : '')} aria-hidden="true">
    {campaign.artwork === 'gift' ? <GiftArtwork /> : campaign.artwork === 'trophy' ? <TrophyArtwork /> : campaign.artwork === 'partner' || campaign.artwork === 'calendar'
      ? <img src={campaign.artwork === 'partner' ? '/foxnance/partnership-rings.webp' : '/foxnance/tool-art/calendar-320.webp'} alt="" width="320" height="240" loading="lazy" />
      : <Icon strokeWidth={1.3} />}
  </div>
}
function Badge({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={'promo-badge ' + tone}><i />{children}</span>
}
function Notice() {
  return <p className="promo-notice"><Info size={17} aria-hidden="true" /> Demonstration campaigns only. No cash, trading credit or real rewards are issued.</p>
}
function Header({ title, description, back }: { title: string; description: string; back?: string }) {
  return <header className="accounts-page-header promo-header">
    <nav className="accounts-breadcrumb" aria-label="Breadcrumb"><SiteLink href="/client/dashboard">Dashboard</SiteLink> / <SiteLink href={root}>Promotions</SiteLink>{back && ' / ' + back}</nav>
    <h1>{title}</h1><p>{description}</p>
  </header>
}
function Card({ view }: { view: CampaignView }) {
  const { campaign: c, eligibility, participation, availability } = view
  return <GlassPanel className="promo-card promo-tilt">
    <Art campaign={c} />
    <div className="promo-card-body">
      <div className="promo-card-tags"><span className="promo-category">{c.category}</span><Badge tone={availability === 'active' ? 'active' : ''}>{availability}</Badge></div>
      <h3>{c.title}</h3><p>{c.description}</p>
      <div className="promo-card-meta"><CalendarDays size={15} aria-hidden="true" /> {date(c.start)} – {date(c.end)}</div>
      <div className="promo-card-meta"><ShieldCheck size={15} aria-hidden="true" /> {participation ? participationLabels[participation.status] : eligibilityLabels[eligibility.state]}</div>
      <SiteLink className="accounts-secondary promo-link" href={campaignPath(c.id)}>View details <ArrowRight size={15} aria-hidden="true" /></SiteLink>
    </div>
  </GlassPanel>
}
function Overview({ data }: { data: PromotionSnapshot }) {
  const [filter, setFilter] = useState<Filter>('All promotions')
  const [category, setCategory] = useState('All categories')
  const tilt = useCardTilt('.promo-tilt')
  const featured = data.campaigns.find(v => v.campaign.featured && v.availability === 'active')
  const active = data.participations.filter(p => ['requested','pending_review','accepted','active'].includes(p.status)).length
  const items = data.campaigns.filter(v => (category === 'All categories' || v.campaign.category === category) && (
    filter === 'All promotions' || filter === 'Available' && v.availability === 'active' ||
    filter === 'Participating' && !!v.participation && ['requested','pending_review','accepted','active'].includes(v.participation.status) ||
    filter === 'Completed' && v.participation?.status === 'completed' || filter === 'Expired' && v.availability === 'expired'))
  return <div className="promo-page" ref={tilt}>
    <Header title="Promotions & Bonuses" description="Explore campaigns, review eligibility and track your participation." />
    <Notice />
    {featured && <GlassPanel className="promo-feature" interactive={false}>
      <div className="promo-feature-copy"><span className="promo-eyebrow"><Gift size={15} /> Featured campaign</span>
        <h2>{featured.campaign.title}</h2><p>{featured.campaign.description}</p>
        <div className="promo-feature-meta"><Badge tone={featured.eligibility.state === "eligible" ? "active" : ""}>{eligibilityLabels[featured.eligibility.state]}</Badge><span>Until {date(featured.campaign.end)} · UTC</span></div>
        <SiteLink className="portal-primary" href={campaignPath(featured.campaign.id)}>View details <ArrowRight size={16} /></SiteLink>
      </div><Art campaign={featured.campaign} large />
    </GlassPanel>}
    <GlassPanel className="promo-summary-bar" interactive={false}>
      <div><span className="promo-summary-icon"><Layers3 size={20} /></span><div><strong>{active}</strong><small>Active participation</small></div></div>
      <div><span className="promo-summary-icon"><Gift size={20} /></span><div><strong>{data.campaigns.filter(v => v.availability === 'active').length}</strong><small>Active campaigns</small></div></div>
      <SiteLink className="accounts-secondary" href={bonuses}>My Bonuses <ArrowRight size={16} /></SiteLink>
    </GlassPanel>
    <section aria-labelledby="promo-campaigns-heading">
      <div className="promo-section-heading"><div><span className="promo-eyebrow">Campaign library</span><h2 id="promo-campaigns-heading">Explore promotions</h2></div>
        <label className="promo-select">Category <select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
      </div>
      <div className="promo-filters" aria-label="Filter campaigns">{filters.map(f => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}</div>
      {items.length ? <div className="promo-grid">{items.map(v => <Card key={v.campaign.id} view={v} />)}</div>
        : <p className="promo-empty" role="status">No campaigns match these filters.</p>}
    </section>
  </div>
}
function Missing() {
  return <div className="promo-page"><Header title="Record unavailable" description="This promotion or participation could not be found for your profile." />
    <SiteLink className="accounts-secondary" href={root}><ArrowLeft size={16} /> Back to promotions</SiteLink></div>
}
function Details({ owner, id, service, revision }: { owner: string; id: string; service: PromotionService; revision: number }) {
  const load = useCallback((s: AbortSignal) => service.details(owner, id, s), [owner, id, service])
  const { state, retry } = usePortalResource(load, revision)
  const [dialog, setDialog] = useState(false), [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [result, setResult] = useState<Participation | null>(null)
  const request = useRef<string | null>(null), pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  async function confirm(view: CampaignView) {
    if (pending.current || !accepted) return
    const controller = new AbortController()
    pending.current = controller
    request.current ??= crypto.randomUUID()
    setBusy(true); setError('')
    try {
      const p = await service.participate(owner, { campaignId: id, termsVersion: view.campaign.terms.version,
        accepted, requestId: request.current }, controller.signal)
      if (!controller.signal.aborted) { setResult(p); setDialog(false) }
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Unable to submit. Please retry.') }
    finally { pending.current = null; if (!controller.signal.aborted) setBusy(false) }
  }
  if (result) return <div className="promo-page"><Header title="Participation submitted" description="Your simulated request is saved." back="Confirmation" />
    <GlassPanel className="promo-content" interactive={false}><CheckCircle2 className="promo-success-icon" size={36} />
      <h2>Request received</h2><p>Status · {participationLabels[result.status]}</p><Notice />
      <div className="promo-actions"><SiteLink className="portal-primary" href={participationPath(result.id)}>View participation</SiteLink>
        <SiteLink className="accounts-secondary" href={bonuses}>My Bonuses</SiteLink></div></GlassPanel></div>
  if (state.status !== 'success') return <ResourceStatus status={state.status} retry={retry} />
  if (!state.data) return <Missing />
  const v = state.data, c = v.campaign
  return <div className="promo-page">
    <Header title={c.title} description={c.description} back="Campaign details" /><Notice />
    <GlassPanel className="promo-detail-hero" interactive={false}><Art campaign={c} large />
      <div><span className="promo-eyebrow">{c.category} campaign</span><h2>Campaign details</h2>
        <Badge tone={v.availability === 'active' ? 'active' : ''}>{v.availability}</Badge>
        <p><CalendarDays size={16} /> {date(c.start)} – {date(c.end)} · UTC</p></div>
    </GlassPanel>
    <div className="promo-detail-grid">
      <section className="promo-prose"><h2>Eligibility & conditions</h2>
        <Badge tone={v.eligibility.state === 'eligible' ? 'active' : ''}>{eligibilityLabels[v.eligibility.state]}</Badge>
        {v.eligibility.reasons.length ? <ul>{v.eligibility.reasons.map(r => <li key={r}>{r}</li>)}</ul> : <p>Your demo profile meets the configured sample requirements.</p>}
        <h3>Applicable account requirements</h3><ul>
          {c.requirements.kycApproved && <li>Approved demo verification</li>}
          {c.requirements.activeLiveAccount && <li>Active live account</li>}
          {c.requirements.activePartner && <li>Active partner profile</li>}
          {c.requirements.currency && <li>{c.requirements.currency} currency</li>}
          {!Object.values(c.requirements).some(Boolean) && <li>No additional requirements in this sample.</li>}
        </ul><h3>Promotional benefit</h3><p>{c.benefit.description}</p>
        <h2>Terms and conditions</h2><p>Demonstration terms · {c.terms.version} · Effective {date(c.terms.effectiveAt)}</p>
        <ul>{c.terms.conditions.map(t => <li key={t}>{t}</li>)}</ul>
      </section>
      <GlassPanel className="promo-content promo-side" interactive={false}><ShieldCheck size={24} aria-hidden="true" />
        <h2>Participation</h2><p>{v.participation ? 'Current status · ' + participationLabels[v.participation.status] : eligibilityLabels[v.eligibility.state]}</p>
        {v.participation ? <SiteLink className="portal-primary" href={participationPath(v.participation.id)}>View participation</SiteLink>
          : <button className="portal-primary" disabled={v.eligibility.state !== 'eligible'} onClick={() => { setAccepted(false); setError(''); setDialog(true) }}>Review participation</button>}
        <SiteLink className="accounts-secondary" href={root}><ArrowLeft size={15} /> Back to promotions</SiteLink>
      </GlassPanel>
    </div>
    {dialog && <Modal onClose={() => { if (!busy) setDialog(false) }} className="promo-modal">
      <h2 id="dialog-heading">Confirm participation</h2><p>{c.title} · Terms {c.terms.version}</p>
      <ul>{c.terms.conditions.map(t => <li key={t}>{t}</li>)}</ul>
      <label className="promo-check"><input type="checkbox" checked={accepted} disabled={busy} onChange={e => setAccepted(e.target.checked)} /> I accept these demonstration terms.</label>
      {error && <p role="alert" className="promo-error">{error}</p>}
      <div className="promo-actions"><button className="accounts-secondary" disabled={busy} onClick={() => setDialog(false)}>Cancel</button>
        <button className="portal-primary" disabled={!accepted || busy} onClick={() => void confirm(v)}>{busy ? 'Submitting…' : 'Confirm participation'}</button></div>
    </Modal>}
  </div>
}

function Bonuses({ data }: { data: PromotionSnapshot }) {
  const [search, setSearch] = useState(''), [status, setStatus] = useState('All statuses')
  const [from, setFrom] = useState(''), [to, setTo] = useState(''), [sort, setSort] = useState('Newest')
  const [page, setPage] = useState(0)
  const size = 8
  const rows = useMemo(() => data.participations.map(p => ({
    p, campaign: data.campaigns.find(c => c.campaign.id === p.campaignId)?.campaign,
    benefit: data.benefits.find(b => b.id === p.benefitId),
  })).filter(r => r.campaign && r.benefit &&
    (r.campaign.title + ' ' + r.p.id).toLowerCase().includes(search.toLowerCase().trim()) &&
    (status === 'All statuses' || r.p.status === status) &&
    (!from || r.p.acceptedAt.slice(0, 10) >= from) && (!to || r.p.acceptedAt.slice(0, 10) <= to))
    .sort((a, b) => (sort === 'Newest' ? -1 : 1) * a.p.acceptedAt.localeCompare(b.p.acceptedAt)),
  [data, search, status, from, to, sort])
  const change = (fn: () => void) => { fn(); setPage(0) }
  const invalid = !!from && !!to && from > to
  return <div className="promo-page">
    <Header title="My Bonuses" description="Review your simulated promotional participation and benefits." back="My Bonuses" />
    <Notice />
    <div className="promo-metrics">
      {[
        ['Participation records', data.participations.length],
        ['Pending review', data.participations.filter(p => p.status === 'pending_review').length],
        ['Completed', data.participations.filter(p => p.status === 'completed').length],
        ['Pending benefits', data.benefits.filter(b => b.status === 'pending').length],
      ].map(([label, value]) => <GlassPanel key={label} className="promo-metric" interactive={false}><small>{label}</small><strong>{value}</strong></GlassPanel>)}
    </div>
    <GlassPanel className="promo-content" interactive={false}>
      <div className="promo-section-heading"><div><span className="promo-eyebrow">Your activity</span><h2>Promotional history</h2></div>
        <SiteLink className="accounts-secondary" href={root}>Explore promotions <ArrowRight size={15} /></SiteLink></div>
      <div className="promo-fields">
        <label><span><Search size={15} /> Search</span><input value={search} placeholder="Campaign or reference" onChange={e => change(() => setSearch(e.target.value))} /></label>
        <label>Status<select value={status} onChange={e => change(() => setStatus(e.target.value))}>
          <option>All statuses</option>{Object.entries(participationLabels).map(([k, v]) => <option value={k} key={k}>{v}</option>)}</select></label>
        <label>From (UTC)<input type="date" value={from} onChange={e => change(() => setFrom(e.target.value))} /></label>
        <label>To (UTC)<input type="date" value={to} onChange={e => change(() => setTo(e.target.value))} /></label>
        <label>Sort<select value={sort} onChange={e => change(() => setSort(e.target.value))}><option>Newest</option><option>Oldest</option></select></label>
      </div>
      {invalid && <p role="alert" className="promo-error">The end date must be on or after the start date.</p>}
      {!invalid && rows.length ? <>
        <div className="promo-history" role="region" aria-label="Promotional history">
          <table><thead><tr><th>Campaign</th><th>Participation date</th><th>Participation</th><th>Benefit</th><th>Details</th></tr></thead>
            <tbody>{rows.slice(page * size, (page + 1) * size).map(({ p, campaign, benefit }) => <tr key={p.id}>
              <td data-label="Campaign"><strong>{campaign!.title}</strong><small>{p.id}</small></td>
              <td data-label="Date">{date(p.acceptedAt)} UTC</td>
              <td data-label="Participation"><Badge>{participationLabels[p.status]}</Badge></td>
              <td data-label="Benefit">{benefit!.status} · {benefit!.kind}</td>
              <td data-label="Details"><SiteLink href={participationPath(p.id)}>View <ArrowRight size={14} /></SiteLink></td>
            </tr>)}</tbody></table>
        </div>
        <div className="promo-actions"><span>{page * size + 1}–{Math.min((page + 1) * size, rows.length)} of {rows.length}</span>
          <button className="accounts-secondary" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
          <button className="accounts-secondary" disabled={(page + 1) * size >= rows.length} onClick={() => setPage(page + 1)}>Next</button></div>
      </> : !invalid && <p className="promo-empty" role="status">No participation records match your filters.</p>}
    </GlassPanel>
  </div>
}

function ParticipationDetails({ owner, id, service, revision }: { owner: string; id: string; service: PromotionService; revision: number }) {
  const load = useCallback((s: AbortSignal) => service.participation(owner, id, s), [owner, id, service])
  const { state, retry } = usePortalResource(load, revision)
  const [copied, setCopied] = useState('')
  async function copy() {
    try { await navigator.clipboard.writeText(id); setCopied('Reference copied.') }
    catch { setCopied('Copy unavailable. Select the reference above to copy it.') }
  }
  if (state.status !== 'success') return <ResourceStatus status={state.status} retry={retry} />
  if (!state.data) return <Missing />
  const { participation: p, benefit: b, campaign: c } = state.data
  return <div className="promo-page"><Header title="Participation details" description={c.title} back="Participation" /><Notice />
    <GlassPanel className="promo-content" interactive={false}>
      <div className="promo-section-heading"><h2>{c.title}</h2><Badge>{participationLabels[p.status]}</Badge></div>
      <dl className="promo-data">
        <div><dt>Participation reference</dt><dd>{p.id} <button className="promo-copy" onClick={() => void copy()} aria-label="Copy participation reference"><Copy size={15} /></button></dd></div>
        <div><dt>Campaign reference</dt><dd>{c.id}</dd></div>
        <div><dt>Accepted terms</dt><dd>{p.termsVersion}</dd></div>
        <div><dt>Accepted at</dt><dd>{transactionDate(p.acceptedAt)}</dd></div>
        <div><dt>Benefit</dt><dd>{b.kind} · {b.status}</dd></div>
        <div><dt>Benefit description</dt><dd>{c.benefit.description}</dd></div>
      </dl>
      <p role="status">{copied}</p>
      <h3>Participation history</h3><ol className="promo-timeline">{p.history.map(h => <li key={h.status + h.at}>
        <Clock3 size={16} aria-hidden="true" /> {participationLabels[h.status]} · {transactionDate(h.at)}{h.reason && ' · ' + h.reason}</li>)}</ol>
      <h3>Benefit history</h3><ol className="promo-timeline">{b.history.map(h => <li key={h.status + h.at}>{h.status} · {transactionDate(h.at)}</li>)}</ol>
      <div className="promo-actions"><SiteLink className="accounts-secondary" href={bonuses}><ArrowLeft size={15} /> My Bonuses</SiteLink>
        <SiteLink className="accounts-secondary" href={campaignPath(c.id)}>Campaign details <Link2 size={15} /></SiteLink></div>
    </GlassPanel>
  </div>
}
function Landing({ path, owner, service, revision }: { path: string; owner: string; service: PromotionService; revision: number }) {
  const load = useCallback((s: AbortSignal) => service.snapshot(owner, s), [owner, service])
  const { state, retry } = usePortalResource(load, revision)
  if (path === root || path === bonuses) {
    if (state.status !== 'success') return <ResourceStatus status={state.status} retry={retry} />
    return path === root ? <Overview data={state.data} /> : <Bonuses data={state.data} />
  }
  return <Missing />
}
export default function PromotionsPage({ path, owner, service, revision }: { path: string; owner: string; service: PromotionService; revision: number }) {
  if (path === root || path === bonuses) return <Landing path={path} owner={owner} service={service} revision={revision} />
  const part = path.match(/^\/client\/promotions\/participation\/([a-zA-Z0-9-]+)$/)
  if (part) return <ParticipationDetails owner={owner} id={part[1]} service={service} revision={revision} />
  const campaign = path.match(/^\/client\/promotions\/([a-zA-Z0-9-]+)$/)
  if (campaign) return <Details owner={owner} id={campaign[1]} service={service} revision={revision} />
  return <Missing />
}
