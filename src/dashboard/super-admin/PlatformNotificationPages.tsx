import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, ArrowLeft, Bell, CheckCheck, CircleAlert, MailOpen, Search } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { adminDate, type SettingValues } from './settingsCatalog'
import { settingsPreferences } from './systemSettings'
import { noticeCategories, pagePlatformNotices, platformNoticePath, type PlatformCategory, type PlatformNoticeQuery,
  type PlatformNotificationService, type PlatformNoticeSnapshot, type ReadCommand } from './platformNotifications'
import './platformNotifications.css'

const root='/super-admin/notifications'
const labels:Record<PlatformCategory,string>={approvals:'Approvals',verification:'KYC & verification',funds:'Funds',
  accounts:'Trading accounts',clients:'Clients',staff:'Staff & roles',partners:'Partners',promotions:'Promotions',
  cms:'CMS',settings:'System settings',reports:'Reports'}
function timestamp(at:string,p:SettingValues) {
  return adminDate(at,p)+' · '+new Intl.DateTimeFormat('en-GB',{timeZone:p.timeZone,hour:'2-digit',minute:'2-digit'}).format(new Date(at))+' '+p.timeZone
}
function useReadAction(service:PlatformNotificationService,version:number) {
  const controller=useRef<AbortController|null>(null)
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('')
  useEffect(()=>()=>controller.current?.abort(),[])
  async function run(command:{action:'read'|'unread';id:string}|{action:'all-read'}) {
    if(controller.current) return false
    const c=new AbortController();controller.current=c;setBusy(true);setMessage('')
    try {
      await service.update({...command,operationId:crypto.randomUUID(),expectedVersion:version} as ReadCommand,c.signal)
      if(!c.signal.aborted) setMessage(command.action==='all-read'?'All authorized notifications marked read.':
        command.action==='read'?'Notification marked read.':'Notification marked unread.')
      return true
    } catch(error) {
      if(!c.signal.aborted) setMessage(error instanceof Error?error.message:'Could not update read state.')
      return false
    } finally {controller.current=null;if(!c.signal.aborted) setBusy(false)}
  }
  return {run,busy,message}
}
type InboxProps={service:PlatformNotificationService;session:PortalSession;snapshot:PlatformNoticeSnapshot;
  query:PlatformNoticeQuery;setQuery:React.Dispatch<React.SetStateAction<PlatformNoticeQuery>>;refresh:()=>void}
export function PlatformInbox({service,session,snapshot,query,setQuery,refresh}:InboxProps) {
  const [search,setSearch]=useState(query.search??''),[confirm,setConfirm]=useState(false),[filters,setFilters]=useState(false)
  const action=useReadAction(service,snapshot.version)
  const preferences=settingsPreferences(session)
  const canManage=hasPermission(session,'notifications:manage-read-state')
  const canDetail=hasPermission(session,'notifications:details:view')
  useEffect(()=>{
    const timer=window.setTimeout(()=>setQuery(q=>(q.search??'')===search?q:{...q,search,page:1}),250)
    return ()=>window.clearTimeout(timer)
  },[search,setQuery])
  const patch=(q:Partial<PlatformNoticeQuery>)=>setQuery(p=>({...p,...q,page:1}))
  const data=pagePlatformNotices(snapshot.items,query)
  const invalid=!!query.from && !!query.to && query.from>query.to
  return <div className="pn-page">
    <header className="sc-heading"><p className="sc-crumb">Super Admin / Notifications</p><h2>Notifications Center</h2>
      <p>Review operational requests and recorded administrative activity.</p></header>
    <div className="pn-stats">{[[Bell,'Total notifications',data.summary.total],[MailOpen,'Unread notifications',data.summary.unread],
      [CircleAlert,'High priority',data.summary.important],[Activity,'In selected dates',data.summary.period]]
      .map(([Icon,title,value])=>{const Symbol=Icon as typeof Bell;return <GlassPanel key={String(title)} interactive={false} className="pn-stat">
        <Symbol size={21} aria-hidden/><span>{String(title)}</span><strong>{String(value)}</strong></GlassPanel>})}</div>
    {!!snapshot.unavailable.length && <p className="pn-warning" role="alert">Partial coverage. Unavailable sources: {snapshot.unavailable.join(', ')}.</p>}
    <GlassPanel interactive={false} className="pn-panel">
      <div className="pn-line"><div><h3>Operational inbox</h3><p>Date filters use UTC. Read state belongs to your demo administrator profile.</p></div>
        <button className="sc-button" onClick={refresh}>Refresh</button>
        {canManage && <button className="sc-button" disabled={action.busy || !data.summary.unread || !!snapshot.unavailable.length}
          onClick={()=>setConfirm(true)}><CheckCheck size={16}/> Mark all authorized as read</button>}</div>
      <div className="pn-filters">
        <label>Search notifications<span className="pn-search"><Search size={16} aria-hidden/>
          <input value={search} placeholder="Title, module or reference" onChange={e=>setSearch(e.target.value)}/></span></label>
        <button className="sc-button pn-toggle" aria-expanded={filters} aria-controls="pn-filter-options" onClick={()=>setFilters(!filters)}>Filter options</button>
        <div id="pn-filter-options" className={'pn-options'+(filters?' open':'')}>
          <label>Category<select aria-label="Category" value={query.category??''} onChange={e=>patch({category:e.target.value as PlatformCategory|''})}>
            <option value="">All categories</option>{noticeCategories.map(c=><option key={c} value={c}>{labels[c]}</option>)}</select></label>
          <label>Priority<select aria-label="Priority" value={query.priority??''} onChange={e=>patch({priority:e.target.value as PlatformNoticeQuery['priority']})}>
            <option value="">All priorities</option><option value="important">High priority</option><option value="general">General</option></select></label>
          <label>Read status<select aria-label="Read status" value={query.read??''} onChange={e=>patch({read:e.target.value as PlatformNoticeQuery['read']})}>
            <option value="">All statuses</option><option value="unread">Unread</option><option value="read">Read</option></select></label>
          <label>From UTC<input type="date" value={query.from??''} onChange={e=>patch({from:e.target.value})}/></label>
          <label>To UTC<input type="date" value={query.to??''} onChange={e=>patch({to:e.target.value})}/></label>
          <label>Sort<select aria-label="Sort" value={query.sort??'newest'} onChange={e=>patch({sort:e.target.value as PlatformNoticeQuery['sort']})}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
        </div>
      </div>
      <div className="pn-line"><button className="sc-button" onClick={()=>{setSearch('');setQuery({})}}>Clear filters</button>
        <span role="status" aria-live="polite">{action.message}</span></div>
      {invalid?<p role="alert">The end date must follow the start date.</p>:!data.items.length?<p className="pn-empty">No matching notifications.</p>:
        <div className="pn-list">{data.items.map(n=><article key={n.id} className={'pn-item'+(!n.read?' unread':'')}>
          <div className="pn-item-copy"><div className="pn-tags"><span>{labels[n.category]}</span>
            <span className={n.priority==='important'?'priority':''}>{n.priority==='important'?'High priority':'General'}</span>
            <span>{n.read?'Read':'Unread'}</span></div><h4>{n.title}</h4><p>{n.message}</p>
            <small>{n.module} · <time dateTime={n.at}>{timestamp(n.at,preferences)}</time> · {n.target}</small></div>
          <div className="pn-actions">{canDetail && <SiteLink className="sc-button" href={platformNoticePath(n.id)}>View details</SiteLink>}
            {canManage && <button className="sc-button" disabled={action.busy} onClick={()=>void action.run({action:n.read?'unread':'read',id:n.id})}>
              {n.read?'Mark unread':'Mark read'}</button>}</div>
        </article>)}</div>}
      <div className="pn-line"><span>{data.total} notifications · Page {data.page} of {data.pages}</span>
        <button className="sc-button" disabled={data.page<=1} onClick={()=>setQuery(q=>({...q,page:data.page-1}))}>Previous</button>
        <button className="sc-button" disabled={data.page>=data.pages} onClick={()=>setQuery(q=>({...q,page:data.page+1}))}>Next</button></div>
    </GlassPanel>
    {confirm && <Modal onClose={()=>{if(!action.busy)setConfirm(false)}}><h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Mark all as read</h2>
      <p>This marks all currently authorized notifications as read, across every page and filter. Business requests remain unchanged.</p>
      <div className="pn-actions"><button className="sc-button" disabled={action.busy} onClick={()=>setConfirm(false)}>Cancel</button>
        <button className="portal-primary" disabled={action.busy} onClick={()=>void action.run({action:'all-read'}).then(ok=>{if(ok)setConfirm(false)})}>Confirm mark all</button></div>
      {action.message && <p role="status">{action.message}</p>}</Modal>}
  </div>
}
export function PlatformNoticeDetails({service,session,id,revision,snapshot}:{service:PlatformNotificationService;session:PortalSession;
  id:string;revision:number;snapshot:PlatformNoticeSnapshot}) {
  const load=useCallback((s:AbortSignal)=>service.detail(id,s),[service,id])
  const {state,retry}=usePortalResource(load,revision,true)
  const action=useReadAction(service,snapshot.version)
  const preferences=settingsPreferences(session)
  const n=state.status==='success'?state.data:null
  return <div className="pn-page"><SiteLink className="sc-button pn-back" href={root}><ArrowLeft size={16}/> Back to notifications</SiteLink>
    <header className="sc-heading"><h2>Notification details</h2><p>Read-only source information and recipient controls.</p></header>
    {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:!n?<GlassPanel interactive={false} className="pn-panel">
      <h3>Notification unavailable</h3><p>This notification is unknown or outside your authorized sources.</p></GlassPanel>:
      <GlassPanel interactive={false} className="pn-panel"><h3>{n.title}</h3><p>{n.message}</p>
        <dl className="pn-detail">{[['Reference',n.id],['Category',labels[n.category]],['Priority',n.priority==='important'?'High priority':'General'],
          ['Timestamp',timestamp(n.at,preferences)],['Read status',n.read?'Read':'Unread'],['Source module',n.module],
          ['Resource reference',n.target],['Source event',n.sourceEvent??'Not recorded']]
          .map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="pn-actions">{n.href && <SiteLink className="sc-button" href={n.href}>Open related resource</SiteLink>}
          {hasPermission(session,'notifications:manage-read-state') && <button className="sc-button" disabled={action.busy}
            onClick={()=>void action.run({action:n.read?'unread':'read',id:n.id})}>{n.read?'Mark unread':'Mark read'}</button>}</div>
        <p role="status" aria-live="polite">{action.message}</p>
      </GlassPanel>}
  </div>
}
