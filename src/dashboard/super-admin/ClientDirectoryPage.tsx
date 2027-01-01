import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Copy, Filter, Search, ShieldCheck, UsersRound, Clock, Layers } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { statusLabels } from '../kycConfig'
import type { VerificationStatus } from '../kycDomain'
import type { DirectoryQuery, createClientDirectory } from './clientDirectory'
import { Avatar, Badge } from './ClientVisuals'
import { useCardTilt } from '../../hooks/useCardTilt'
import { AdminBadge, ExportClients, ManageClient, type Administration } from './ClientManagement'
import { adminStatuses, type AdminDirectoryQuery, type AdminStatus } from './clientAdministration'
import { hasPermission } from '../permissions'
import type { PortalSession } from '../domain'
import type { DirectoryNavigation } from './directoryNavigation'
import { adminDate, type SettingValues } from './settingsCatalog'
import './clients.css'

type DirectoryService = ReturnType<typeof createClientDirectory>
const initial: DirectoryQuery = { search:'', sort:'reference', direction:'asc', page:1, size:10 }
const statuses = Object.keys(statusLabels) as VerificationStatus[]
const countries = ['United Kingdom','United Arab Emirates','Canada','Australia']
const partners = ['Not enrolled','Pending','Active','Restricted','Rejected','Suspended']
function clientPath(id: string) { return '/super-admin/users/' + encodeURIComponent(id) }
function Filters({query, apply, close,assign,admin}: {query:AdminDirectoryQuery; apply:(q:AdminDirectoryQuery)=>void; close:()=>void;assign:boolean;admin:Administration}) {
  const [draft,setDraft] = useState(query)
  const loadReps=useCallback((signal:AbortSignal)=>assign?admin.representatives('',signal):Promise.resolve([]),[admin,assign])
  const reps=usePortalResource(loadReps)
  const patch = (value:AdminDirectoryQuery) => setDraft(d => ({...d,...value}))
  const invalid = !!draft.from && !!draft.to && draft.from > draft.to
  return <Modal drawer className="sc-filter-drawer" onClose={close}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Advanced filters</h2>
    <form onSubmit={e => {e.preventDefault(); if (!invalid) {apply(draft); close()}}}>
      <label>Administrative status<select value={draft.adminStatus ?? ''} onChange={e=>patch({adminStatus:e.target.value as AdminStatus | ''})}>
        <option value="">All statuses</option>{adminStatuses.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
      {assign && <label>Sales representative<select value={draft.representative ?? ''} onChange={e=>patch({representative:e.target.value || undefined})}>
        <option value="">All representatives</option><option value="unassigned">Unassigned</option>
        {reps.state.status==='success' && reps.state.data.map(r=><option key={r.id} value={r.id}>{r.name} · {r.status}</option>)}</select></label>}
      <label>Verification status<select value={draft.verification ?? ''} onChange={e=>patch({verification:e.target.value as DirectoryQuery['verification']})}>
        <option value="">All statuses</option><option value="pending">All pending</option>{statuses.map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
      <label>Country<select value={draft.country ?? ''} onChange={e=>patch({country:e.target.value})}>
        <option value="">All countries</option>{countries.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Account availability<select value={draft.account ?? ''} onChange={e=>patch({account:e.target.value as DirectoryQuery['account'],activeLive:false})}>
        <option value="">Any</option><option value="live">Live</option><option value="demo">Demo</option></select></label>
      <label>Partner status<select value={draft.partner ?? ''} onChange={e=>patch({partner:e.target.value})}>
        <option value="">All partners</option>{partners.map(p=><option key={p}>{p}</option>)}</select></label>
      <label>Registered from<input type="date" value={draft.from ?? ''} onChange={e=>patch({from:e.target.value})}/></label>
      <label>Registered to<input type="date" value={draft.to ?? ''} onChange={e=>patch({to:e.target.value})}/></label>
      {invalid && <p role="alert">The end date must follow the start date.</p>}
      <div className="sc-actions"><button type="button" onClick={()=>setDraft({...initial,search:query.search})}>Reset filters</button>
        <button className="portal-primary" disabled={invalid}>Apply filters</button></div>
    </form>
  </Modal>
}

export function ClientDirectoryPage({admin,session, revision, navigation, setNavigation,preferences}: {service:DirectoryService;admin:Administration;session:PortalSession; revision:number; navigation:DirectoryNavigation; setNavigation:Dispatch<SetStateAction<DirectoryNavigation>>;preferences:SettingValues}) {
  const tilt = useCardTilt('.sc-metric')
  const [query,setQuery] = useState<AdminDirectoryQuery>({...navigation.query,size:navigation.query.size??preferences.directorySize})
  const [term,setTerm] = useState(query.search ?? '')
  const [filterOpen,setFilterOpen] = useState(false)
  const [copied,setCopied] = useState('')
  const restore = useRef(navigation.scroll)
  const update = (next:AdminDirectoryQuery) => {
    const q = {...next,page:1}
    setQuery(q); setNavigation({query:q,scroll:0})
  }
  useEffect(()=>{
    const timer = window.setTimeout(()=>setTerm(query.search ?? ''),250)
    return ()=>window.clearTimeout(timer)
  },[query.search])
  const effective = { ...query, search:term }
  const list = useCallback((signal:AbortSignal)=>admin.list({...query,search:term},signal),
    // Search is applied through the debounced term.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [admin,term,query.verification,query.country,query.account,query.partner,query.from,query.to,query.activeLive,query.sort,query.direction,query.page,query.size,query.adminStatus,query.representative])
  const rows = usePortalResource(list,revision,true)
  useLayoutEffect(()=>{
    if (rows.state.status === 'success' && restore.current) {
      window.scrollTo({top:restore.current,behavior:'instant'}); restore.current=0
    }
  },[rows.state])
  const goPage = (page:number) => {const q={...query,page};setQuery(q);setNavigation({query:q,scroll:0})}
  const reset = () => {update({...initial,size:preferences.directorySize});setTerm('')}
  const filterKeys = (['verification','country','account','partner','from','to','activeLive','adminStatus','representative'] as const).filter(k=>query[k])
  const cards = [
    ['Total Clients',rows.state.status==='success'?rows.state.data.summary.total:null,UsersRound,()=>update({...query,verification:'',activeLive:false})],
    ['Verified Clients',rows.state.status==='success'?rows.state.data.summary.verified:null,ShieldCheck,()=>update({...query,verification:'approved',activeLive:false})],
    ['Pending Verification',rows.state.status==='success'?rows.state.data.summary.pending:null,Clock,()=>update({...query,verification:'pending',activeLive:false})],
    ['Clients with Active Live Accounts',rows.state.status==='success'?rows.state.data.summary.activeLive:null,Layers,()=>update({...query,verification:'',activeLive:true})],
  ] as const
  return <section className="sc-page">
    <div className="sc-heading"><div><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Back to dashboard</SiteLink> / Users &amp; Clients</p><h2>Users &amp; Clients</h2>
      <p>View registered clients, verification status, trading accounts, and account activity.</p></div></div>
    <div className="sc-metrics" ref={tilt}>{cards.map(([label,value,Icon,action])=>
      <GlassPanel key={label} className="sc-metric"><button onClick={action}>
        <Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value ?? '—'}</strong></span></button></GlassPanel>)}</div>
    <p className="sc-note">Counts reflect the current filters. Verification includes simulated directory records. Active live accounts cover shared records only. Pending includes review, progress and additional information.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="sc-toolbar"><label className="sc-search"><Search size={18} aria-hidden/>
        <input aria-label="Search clients" placeholder="Search clients or accounts" value={query.search ?? ''}
          onChange={e=>update({...query,search:e.target.value})}/>
        {query.search && <button aria-label="Clear search" onClick={()=>update({...query,search:''})}>×</button>}</label>
        <button className="sc-button" onClick={()=>setFilterOpen(true)}><Filter size={16}/> Filters</button>
        {hasPermission(session,'clients:export') && <ExportClients admin={admin} query={{...query,search:term}} count={rows.state.status==='success' && term === (query.search ?? '') ? rows.state.data.summary.total : 0}/>}
        <label className="sc-sort">Sort<select value={(query.sort ?? 'registered')+':'+(query.direction ?? 'desc')}
          onChange={e=>{const [sort,direction]=e.target.value.split(':');update({...query,sort:sort as DirectoryQuery['sort'],direction:direction as DirectoryQuery['direction']})}}>
          {(['registered','name','reference','verification'] as const).flatMap(s=>(['asc','desc'] as const).map(d=>
            <option key={s+d} value={s+':'+d}>{s[0].toUpperCase()+s.slice(1)} · {d === 'asc' ? 'Ascending' : 'Descending'}</option>))}</select></label>
      </div>
      {!!filterKeys.length && <div className="sc-chips">{filterKeys.map(k=><button key={k} onClick={()=>update({...query,[k]:undefined})}>
        {k === 'verification' && query.verification ? query.verification==='pending'?'Pending verification':statusLabels[query.verification] : k === 'activeLive' ? 'Active live' : String(query[k])} ×</button>)}
        <button onClick={reset}>Clear all</button></div>}
      <div aria-live="polite" className="sc-count">{rows.state.status==='success' && term === (query.search ?? '') ?
        rows.state.data.total+(rows.state.data.total===1?' client found':' clients found') : 'Loading clients…'}</div>
      {rows.state.status !== 'success' ? <ResourceStatus status={rows.state.status} retry={rows.retry}/> :
        term !== (query.search ?? '') ? <p role="status">Searching…</p> :
        !rows.state.data.total ? <div className="sc-empty"><h3>No matching clients</h3><p>Adjust your search or clear the filters.</p>
          <button className="sc-button" onClick={reset}>Clear search and filters</button></div> :
        <><div className="sc-table-scroll"><table className="sc-table"><thead><tr>
          {['Client ID','Client','Country','Verification','Admin status','Accounts','Registered','Actions'].map(c=><th key={c} scope="col">{c}</th>)}
        </tr></thead><tbody>{rows.state.data.items.map(c=><tr key={c.id}>
          <td><SiteLink href={clientPath(c.id)} onClick={()=>{setNavigation({query:effective,scroll:window.scrollY})}}>{c.reference}</SiteLink></td>
          <td><div className="sc-person"><Avatar name={c.name}/><span><strong>{c.name}</strong><small>{c.email}</small>
            {c.source==='simulated' && <small>Simulated directory</small>}</span></div></td>
          <td data-label="Country">{c.country ?? 'Unavailable'}</td><td data-label="Verification"><Badge status={c.verification}/></td>
          <td data-label="Admin status"><AdminBadge status={c.adminStatus}/></td>
          <td data-label="Accounts">{c.live === null ? 'Unavailable' : c.live+' live / '+c.demo+' demo'}</td><td data-label="Registered">{c.registered ? adminDate(c.registered,preferences) : 'Unavailable'}</td>
          <td><div className="sc-row-actions"><SiteLink aria-label={'View client '+c.name} href={clientPath(c.id)}
            onClick={()=>{setNavigation({query:effective,scroll:window.scrollY})}}><ArrowRight size={16}/></SiteLink>
            <button aria-label={'Copy client reference '+c.reference} onClick={()=>{
              if (!navigator.clipboard) {setCopied('Copy unavailable'); return}
              void navigator.clipboard.writeText(c.reference).then(()=>setCopied(c.reference+' copied'),()=>setCopied('Copy unavailable'))
            }}>
              <Copy size={15}/></button><ManageClient client={c} admin={admin} session={session} revision={revision}/></div></td>
        </tr>)}</tbody></table></div>
        <div className="sc-pagination"><span>Page {rows.state.data.page} of {rows.state.data.pages} · {rows.state.data.total} results</span>
          <label>Rows<select aria-label="Rows" value={query.size ?? 10} onChange={e=>update({...query,size:Number(e.target.value)})}>
            {[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={rows.state.data.page<=1} onClick={()=>goPage((query.page ?? 1)-1)}><ChevronLeft size={16}/> Previous</button>
          <button disabled={rows.state.data.page>=rows.state.data.pages} onClick={()=>goPage((query.page ?? 1)+1)}>Next <ChevronRight size={16}/></button>
        </div></>}
      <span className="sc-sr" role="status">{copied && <><Check size={12}/>{copied}</>}</span>
    </GlassPanel>
    {filterOpen && <Filters query={query} apply={update} close={()=>setFilterOpen(false)} assign={hasPermission(session,'clients:assign')} admin={admin}/>}
  </section>
}
