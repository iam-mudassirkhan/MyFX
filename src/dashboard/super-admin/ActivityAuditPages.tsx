import { useCallback, useEffect, useState } from 'react'
import { Activity, ArrowLeft, ClipboardCheck, Download, FileClock, Search, ShieldCheck } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { adminDate, type SettingValues } from './settingsCatalog'
import { settingsPreferences } from './systemSettings'
import { auditLabels, pageAudit, type ActivityAuditService, type AuditQuery, type AuditModule, type AuditOutcome } from './activityAudit'
import './activityAudit.css'

const root='/super-admin/activity'
const outcomes:AuditOutcome[]=['recorded','approved','rejected','information_requested']
const label=(v:string)=>v.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())
function stamp(at:string,prefs:SettingValues) {
  return adminDate(at,prefs)+' · '+new Intl.DateTimeFormat('en-GB',{timeZone:prefs.timeZone,hour:'2-digit',minute:'2-digit',
    second:'2-digit'}).format(new Date(at))+' '+prefs.timeZone
}
export function ActivityDirectory({service,session,revision}:{service:ActivityAuditService;session:PortalSession;revision:number}) {
  const preferences=settingsPreferences(session)
  const [query,setQuery]=useState<AuditQuery>(()=>{
    const saved=history.state?.activityFilters
    return saved?.owner===session.user.id ? saved.query : {}
  })
  useEffect(()=>{
    // Store only non-sensitive navigation filters on this history entry.
    const {module,action,outcome,from,to,direction,page,size}=query
    if(location.pathname===root) history.replaceState({...history.state,activityFilters:{owner:session.user.id,
      query:{module,action,outcome,from,to,direction,page,size}}},'')
  },[query,session.user.id])
  const [search,setSearch]=useState(query.search??''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  const [filtersOpen,setFiltersOpen]=useState(false)
  useEffect(()=>{
    const timer=window.setTimeout(()=>setQuery(q=>q.search===search?q:{...q,search,page:1}),250)
    return ()=>window.clearTimeout(timer)
  },[search,setQuery])
  const patch=(value:Partial<AuditQuery>)=>setQuery(q=>({...q,...value,page:1}))
  const invalid=!!query.from && !!query.to && query.from>query.to
  const load=useCallback((s:AbortSignal)=>service.snapshot(s),[service])
  const resource=usePortalResource(load,revision)
  const state=resource.state.status==='success'?{status:'success' as const,data:pageAudit(resource.state.data,query)}:resource.state
  const retry=resource.retry
  async function download() {
    if(busy || invalid) return
    setBusy(true);setMessage('')
    try {
      const csv=await service.exportCsv(query,new AbortController().signal)
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
      const a=document.createElement('a');a.href=url;a.download='foxnance-activity-demo.csv';a.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
      setMessage('Filtered demo CSV downloaded.')
    } catch {setMessage('Export unavailable. Check source availability and try again.')} finally {setBusy(false)}
  }
  return <div className="aa-page">
    <header className="sc-heading"><p className="sc-crumb">Super Admin / Activity Logs</p><h2>Activity Logs</h2>
      <p>Inspect recorded administrative activity across supported platform modules.</p></header>
    {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:<>
      <div className="aa-stats">{[[FileClock,'Total recorded events',state.data.summary.total],
        [Activity,'Events in selected dates',state.data.summary.period],[ClipboardCheck,'Approval decisions',state.data.summary.decisions]]
        .map(([Icon,title,value])=>{const Symbol=Icon as typeof Activity;return <GlassPanel key={String(title)} interactive={false} className="aa-stat">
          <Symbol size={21} aria-hidden/><span>{String(title)}</span><strong>{String(value)}</strong></GlassPanel>})}</div>
      {!!state.data.unavailable.length && <p role="alert" className="aa-warning">Some sources are unavailable: {state.data.unavailable.map(m=>auditLabels[m]).join(', ')}. Counts may be incomplete.</p>}
      <GlassPanel interactive={false} className="aa-panel">
        <div className="aa-line"><div><h3>Administrative activity</h3><p>Read-only demo history · Date filters use UTC.</p></div>
          {hasPermission(session,'activity:export') && <button className="sc-button" disabled={busy || !state.data.total || invalid || !!state.data.unavailable.length}
            onClick={()=>void download()}><Download size={16}/> Export CSV</button>}</div>
        <div className="aa-filters">
          <label className="aa-search"><span>Search activity</span><span><Search size={16} aria-hidden/>
            <input value={search} placeholder="Event, actor or resource" onChange={e=>setSearch(e.target.value)}/></span></label>
          <button className="sc-button aa-filter-toggle" aria-expanded={filtersOpen} aria-controls="aa-filter-options"
            onClick={()=>setFiltersOpen(!filtersOpen)}>Filter options</button>
          <div id="aa-filter-options" className={'aa-filter-options'+(filtersOpen?' is-open':'')}>
          <label>Module<select aria-label="Module" value={query.module??''} onChange={e=>patch({module:e.target.value as AuditModule|''})}>
            <option value="">All modules</option>{state.data.modules.map(m=><option key={m} value={m}>{auditLabels[m]}</option>)}</select></label>
          <label>Action<select aria-label="Action" value={query.action??''} onChange={e=>patch({action:e.target.value})}><option value="">All actions</option>
            {state.data.actions.map(a=><option key={a} value={a}>{label(a)}</option>)}</select></label>
          <label>Actor<select aria-label="Actor" value={query.actor??''} onChange={e=>patch({actor:e.target.value})}><option value="">All actors</option>
            {state.data.actors.map(a=><option key={a}>{a}</option>)}</select></label>
          <label>Outcome<select aria-label="Outcome" value={query.outcome??''} onChange={e=>patch({outcome:e.target.value as AuditOutcome|''})}>
            <option value="">All outcomes</option>{outcomes.map(o=><option key={o} value={o}>{label(o)}</option>)}</select></label>
          <label>From UTC<input type="date" value={query.from??''} onChange={e=>patch({from:e.target.value})}/></label>
          <label>To UTC<input type="date" value={query.to??''} onChange={e=>patch({to:e.target.value})}/></label>
          <label>Sort<select aria-label="Sort" value={query.direction??'desc'} onChange={e=>patch({direction:e.target.value as 'asc'|'desc'})}>
            <option value="desc">Newest first</option><option value="asc">Oldest first</option></select></label>
          </div>
        </div>
        <div className="aa-line"><button className="sc-button" onClick={()=>{setSearch('');setQuery({});setMessage('')}}>Clear filters</button>
          <span role="status">{message}</span></div>
        {invalid?<p role="alert">The end date must follow the start date.</p>:!state.data.items.length?
          <p className="aa-empty">No recorded events match these filters.</p>:<>
          <div className="aa-table"><table><thead><tr>{['Timestamp','Actor / role','Module','Action','Target','Outcome','Details'].map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>{state.data.items.map(e=><tr key={e.id}><td><time dateTime={e.at}>{stamp(e.at,preferences)}</time></td>
              <td>{e.actor??'Unavailable'}<small>{e.role??'Role unavailable'}</small></td><td>{auditLabels[e.module]}</td>
              <td>{label(e.action)}</td><td>{e.target}</td><td><span className="sa-badge">{label(e.outcome)}</span></td>
              <td>{hasPermission(session,'activity:details:view') && <SiteLink className="sc-button" href={root+'/'+encodeURIComponent(e.id)}>View details</SiteLink>}</td>
            </tr>)}</tbody></table></div>
          <div className="aa-mobile">{state.data.items.map(e=><article key={e.id}><strong>{label(e.action)} · {auditLabels[e.module]}</strong>
            <p>{e.target} · {label(e.outcome)}</p><small>{e.actor??'Actor unavailable'} · {stamp(e.at,preferences)}</small>
            {hasPermission(session,'activity:details:view') && <SiteLink className="sc-button" href={root+'/'+encodeURIComponent(e.id)}>View details</SiteLink>}</article>)}</div>
          <div className="aa-line"><span>{state.data.total} events · Page {state.data.page} of {state.data.pages}</span>
            <button className="sc-button" disabled={state.data.page<=1} onClick={()=>setQuery(q=>({...q,page:state.data.page-1}))}>Previous</button>
            <button className="sc-button" disabled={state.data.page>=state.data.pages} onClick={()=>setQuery(q=>({...q,page:state.data.page+1}))}>Next</button>
            <label>Page size <select aria-label="Page size" value={query.size??10} onChange={e=>patch({size:Number(e.target.value)})}>
              {[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label></div></>}
      </GlassPanel></>}
    <details className="aa-coverage"><summary>Source coverage and limitations</summary>
      <p>Events come from recorded administrative histories. KYC, deposit and withdrawal review decisions appear under Approval Center.
        Business lifecycle changes without an administrative audit record are not included.</p>
      <p>Private notes and reasons are excluded. Local demo history can be changed in browser storage and is not a certified audit record.</p>
    </details>
    <p className="aa-note"><ShieldCheck size={16}/> Browser-local demo history. Source records remain unchanged.</p>
  </div>
}
export function ActivityDetails({service,session,id,revision}:{service:ActivityAuditService;session:PortalSession;id:string;revision:number}) {
  const preferences=settingsPreferences(session)
  const load=useCallback((s:AbortSignal)=>service.detail(id,s),[service,id])
  const {state,retry}=usePortalResource(load,revision)
  return <div className="aa-page"><SiteLink className="sc-button" href={root}><ArrowLeft size={16}/> Back to activity logs</SiteLink>
    <header className="sc-heading"><p className="sc-crumb">Super Admin / Activity Logs / Event</p><h2>Activity event details</h2></header>
    {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:!state.data?<GlassPanel interactive={false} className="aa-panel">
      <h3>Event unavailable</h3><p>This event does not exist or is outside your authorized sources.</p></GlassPanel>:
      <GlassPanel interactive={false} className="aa-panel"><h3>{label(state.data.action)}</h3>
        <dl className="aa-detail">{[['Event reference',state.data.id],['Timestamp',stamp(state.data.at,preferences)],
          ['Actor',state.data.actor??'Unavailable'],['Role',state.data.role??'Unavailable'],['Module',auditLabels[state.data.module]],
          ['Target',state.data.target],['Outcome',label(state.data.outcome)],['Summary',state.data.summary]]
          .map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {state.data.href && <SiteLink className="sc-button" href={state.data.href}>Open related resource</SiteLink>}
        <p className="aa-note">Review outcomes do not execute financial settlement or change source lifecycle status. Private reasons and payloads are excluded.</p>
      </GlassPanel>}
  </div>
}
