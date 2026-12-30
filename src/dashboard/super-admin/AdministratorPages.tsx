import { useCallback, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Copy, Shield, UsersRound, LockKeyhole, Mail, UserCheck, Search } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { transactionDate } from '../format'
import { useCardTilt } from '../../hooks/useCardTilt'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { administratorStatuses, roleTemplates, statusLabel, templateLabel, type AdminQuery, type Administrator } from './administratorManagement'
import { AdministratorAction, AdministratorBadge, AdministratorHistory, type AdministratorService } from './AdministratorActions'
import { initialAdministratorNavigation, type AdministratorNavigation } from './administratorNavigation'
import './clients.css'


const pathFor=(id:string)=>'/super-admin/admins/'+encodeURIComponent(id)
const date=(value:string|null)=>value?transactionDate(value):'Unavailable'
function CopyReference({record}:{record:Administrator}) {
  const [message,setMessage]=useState('')
  return <><button type="button" aria-label={'Copy reference '+record.reference} onClick={()=>{
    if(!navigator.clipboard) {setMessage('Copy unavailable');return}
    void navigator.clipboard.writeText(record.reference).then(()=>setMessage('Reference copied'),()=>setMessage('Copy unavailable'))
  }}><Copy size={15}/></button><span className="sc-sr" role="status">{message}</span></>
}
export function AdministratorDirectory({service,session,revision,navigation,setNavigation}: {
  service:AdministratorService;session:PortalSession;revision:number;navigation:AdministratorNavigation
  setNavigation:Dispatch<SetStateAction<AdministratorNavigation>>
}) {
  const [query,setQuery]=useState(navigation.query)
  const restore=useRef(navigation.scroll)
  const tilt=useCardTilt('.am-metric')
  const load=useCallback((signal:AbortSignal)=>service.list(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  function update(patch:Partial<AdminQuery>) {
    const next={...query,...patch,page:patch.page ?? 1}
    setQuery(next);setNavigation({query:next,scroll:0})
  }
  useLayoutEffect(()=>{
    if(resource.state.status==='success' && restore.current) {
      window.scrollTo({top:restore.current,behavior:'instant'});restore.current=0
    }
  },[resource.state])
  const data=resource.state.status==='success'?resource.state.data:null
  const cards=[
    ['Total Administrators',data?.summary.total,UsersRound],['Active Administrators',data?.summary.active,UserCheck],
    ['Restricted / Suspended',data?.summary.restricted,LockKeyhole],['Pending Invitations',data?.summary.pending,Mail],
  ] as const
  return <section className="sc-page am-page">
    <div className="sc-heading"><div><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Back to dashboard</SiteLink> / Admin Management</p>
      <h2>Admin Management</h2><p>Manage simulated administrator profiles, invitations and role assignments.</p></div>
      <AdministratorAction service={service} session={session} revision={revision} invite/></div>
    <div className="sc-metrics" ref={tilt}>{cards.map(([label,value,Icon])=><GlassPanel key={label} className="sc-metric am-metric">
      <div className="am-metric-content"><Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value ?? '—'}</strong></span></div>
    </GlassPanel>)}</div>
    <p className="sc-note">Summary covers all directory records. Total includes the protected Super Admin. Active, restricted, suspended and pending use the displayed demo status. Cancelled invitations count only toward the total.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="am-filters">
        <label className="sc-search"><Search size={18}/><input aria-label="Search administrators" placeholder="Search name, reference or email" value={query.search ?? ''} onChange={e=>update({search:e.target.value})}/></label>
        <label>Status<select value={query.status ?? ''} onChange={e=>update({status:e.target.value as AdminQuery['status']})}>
          <option value="">All statuses</option>{administratorStatuses.map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}</select></label>
        <label>Role template<select value={query.template ?? ''} onChange={e=>update({template:e.target.value as AdminQuery['template']})}>
          <option value="">All templates</option><option value="super-admin">Super Admin</option>
          {roleTemplates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label>Created from<input type="date" value={query.from ?? ''} max={query.to || undefined} onChange={e=>update({from:e.target.value})}/></label>
        <label>Created to<input type="date" value={query.to ?? ''} min={query.from || undefined} onChange={e=>update({to:e.target.value})}/></label>
        <label>Sort<select value={(query.sort ?? 'reference')+':'+(query.direction ?? 'asc')} onChange={e=>{
          const [sort,direction]=e.target.value.split(':');update({sort:sort as AdminQuery['sort'],direction:direction as AdminQuery['direction']})
        }}>
          {(['reference','name','createdAt','status','template'] as const).flatMap(s=>(['asc','desc'] as const).map(d=>
            <option key={s+d} value={s+':'+d}>{({reference:'Reference',name:'Name',createdAt:'Created',status:'Status',template:'Role'})[s]} · {d==='asc'?'Ascending':'Descending'}</option>))}</select></label>
        <button className="sc-button" onClick={()=>{const next=initialAdministratorNavigation();setQuery(next.query);setNavigation(next)}}>Clear filters</button>
      </div>
      <p className="sc-note">Date filters exclude records with unavailable creation dates.</p>
      <div className="sc-count" aria-live="polite">{data?data.total+' administrators found':'Loading administrators…'}</div>
      {!data?<ResourceStatus status={resource.state.status==='error'?'error':'loading'} retry={resource.retry}/>:
        !data.total?<div className="sc-empty"><h3>No administrators found</h3><p>Adjust the directory filters.</p></div>:
        <><div className="sc-table-scroll"><table className="sc-table"><thead><tr>
          {['Reference','Administrator','Role template','Status','Created / invited','Last activity','Actions'].map(c=><th key={c} scope="col">{c}</th>)}
        </tr></thead><tbody>{data.items.map(r=><tr key={r.id}>
          <td><SiteLink href={pathFor(r.id)} onClick={()=>setNavigation({query,scroll:window.scrollY})}>{r.reference}</SiteLink></td>
          <td><div className="sc-person"><span><strong>{r.name}</strong><small>{r.email}</small><small>{r.source==='registered'?'Registered demo identity':'Simulated record'}{r.protected?' · Protected':''}</small></span></div></td>
          <td data-label="Role">{templateLabel(r.template)}</td><td data-label="Status"><AdministratorBadge status={r.status}/></td>
          <td data-label="Created">{date(r.createdAt)}</td><td data-label="Last activity">{date(r.lastActivityAt)}</td>
          <td><div className="sc-row-actions"><SiteLink aria-label={'View administrator '+r.name} href={pathFor(r.id)}
            onClick={()=>setNavigation({query,scroll:window.scrollY})}><ArrowRight size={16}/></SiteLink>
            <CopyReference record={r}/><AdministratorAction service={service} session={session} record={r} revision={revision}/></div></td>
        </tr>)}</tbody></table></div>
        <div className="sc-pagination"><span>Page {data.page} of {data.pages} · {data.total} results</span>
          <label>Rows<select value={query.size ?? 10} onChange={e=>update({size:Number(e.target.value)})}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={data.page<=1} onClick={()=>update({page:data.page-1})}>Previous</button>
          <button disabled={data.page>=data.pages} onClick={()=>update({page:data.page+1})}>Next</button>
        </div></>}
    </GlassPanel>
  </section>
}
export function AdministratorDetails({id,service,session,revision}:{id:string;service:AdministratorService;session:PortalSession;revision:number}) {
  const [tab,setTab]=useState<'overview'|'access'|'history'>('overview')
  const load=useCallback((signal:AbortSignal)=>service.get(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  const r=resource.state.status==='success'?resource.state.data:null
  const tabs=([['overview','Overview'],['access','Role and Access Summary'],['history','Administrative History']] as const)
    .filter(([key])=>key!=='history' || hasPermission(session,'admins:history:view'))
  return <section className="sc-page am-page">
    <SiteLink className="sc-back" href="/super-admin/admins"><ArrowLeft size={16}/> Back to Admin Management</SiteLink>
    <p className="sc-crumb">Platform / Admin Management / Administrator Details</p>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      !r?<GlassPanel className="sc-section" interactive={false}><h2>Administrator unavailable</h2><p>This reference could not be found.</p></GlassPanel>:
      <>
        <GlassPanel className="sc-client-header" interactive={false}><span className="am-avatar"><Shield size={24}/></span>
          <div><h2>{r.name}</h2><p>{r.reference} · {r.email}</p></div><AdministratorBadge status={r.status}/>
          <AdministratorAction service={service} session={session} record={r} revision={revision} detail/>
        </GlassPanel>
        <div className="sc-tabs" role="tablist" aria-label="Administrator details sections">
          {tabs.map(([key,label],i)=><button key={key} id={'am-tab-'+key} role="tab" aria-selected={tab===key} aria-controls="am-panel"
            tabIndex={tab===key?0:-1} onClick={()=>setTab(key)} onKeyDown={e=>{
              if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
              e.preventDefault()
              const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
              setTab(tabs[n][0]);document.getElementById('am-tab-'+tabs[n][0])?.focus()
            }}>{label}</button>)}
        </div>
        <GlassPanel className="sc-section" interactive={false}><div role="tabpanel" id="am-panel" aria-labelledby={'am-tab-'+tab} tabIndex={0}>
          <h3>{tabs.find(t=>t[0]===tab)?.[1]}</h3>
          {tab==='overview' ? <dl className="sc-fields">
            {[
              ['Display name',r.name],['Admin reference',r.reference],['Role template',templateLabel(r.template)],
              ['Administrative status',statusLabel[r.status]],['Created / invited',date(r.createdAt)],
              ['Invitation state',r.source==='registered'?'Registered demo identity':r.status==='pending'?'Pending invitation':r.status==='cancelled'?'Cancelled':'Simulated record'],
              ['Last activity',date(r.lastActivityAt)],['Identity source',r.source==='registered'?'Registered demo identity':'Simulated record'],
            ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl> : tab==='access' ? <>
            <p>Current template · {templateLabel(r.template)}</p>
            {r.template==='super-admin'?<p>Protected Super Admin identity. This module cannot change its access.</p>:<>
              <p>Scope · {roleTemplates.find(t=>t.id===r.template)?.scope}</p>
              <ul>{roleTemplates.find(t=>t.id===r.template)?.permissions.map(p=><li key={p}>{p}</li>)}</ul>
              <p>Assigned · {r.assignedAt?date(r.assignedAt):'Unavailable'} · {r.assignedBy==='demo-super_admin'?'Demo Super Admin':r.assignedBy ?? 'Unavailable'}</p>
            </>}
            <p className="sc-note">Templates are simulated descriptions and grant no login or client data access.</p>
          </> : <AdministratorHistory service={service} id={r.id} revision={revision}/>}
        </div></GlassPanel>
      </>}
  </section>
}
