import { useCallback, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Shield, Layers, UsersRound, UserCheck, Search } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { transactionDate } from '../format'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { RoleActions } from './RoleActions'
import { RoleMatrix } from './RoleMatrix'
import type { RoleManagement, RoleQuery } from './roleManagement'
import { initialRoleNavigation, type RoleNavigation } from './roleNavigation'

import './clients.css'
import './roles.css'

const pathFor=(id:string)=>'/super-admin/roles/'+encodeURIComponent(id)
function scopeLabel(grants:readonly {scope:string}[]) {return [...new Set(grants.map(g=>g.scope))].join(', ') || 'None'}
function Badge({active}:{active:boolean}) {return <span className={'am-badge '+(active?'active':'suspended')}>{active?'Active':'Inactive'}</span>}
export function RoleDirectory({service,session,revision,navigation,setNavigation}:{
  service:RoleManagement;session:PortalSession;revision:number;navigation:RoleNavigation
  setNavigation:Dispatch<SetStateAction<RoleNavigation>>
}) {
  const [query,setQuery]=useState(navigation.query)
  const restore=useRef(navigation.scroll)
  const load=useCallback((signal:AbortSignal)=>service.list(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  function update(patch:Partial<RoleQuery>) {
    const next={...query,...patch,page:patch.page ?? 1}
    setQuery(next);setNavigation({query:next,scroll:0})
  }
  const remember=()=>setNavigation({query,scroll:window.scrollY})
  useLayoutEffect(()=>{
    if(resource.state.status==='success' && restore.current) {window.scrollTo({top:restore.current,behavior:'instant'});restore.current=0}
  },[resource.state])
  const data=resource.state.status==='success'?resource.state.data:null
  const cards=[['Total Role Templates',data?.summary.total,Layers],['Active Templates',data?.summary.active,UserCheck],
    ['Custom Templates',data?.summary.custom,Shield],['Assigned Staff',data?.summary.assigned,UsersRound]] as const
  return <section className="sc-page roles-page">
    <div className="sc-heading"><div><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Back to dashboard</SiteLink> / Roles &amp; Permissions</p>
      <h2>Roles &amp; Permissions</h2><p>Manage simulated staff templates and review permission scopes.</p></div>
      <RoleActions service={service} session={session}/></div>
    <div className="sc-metrics">{cards.map(([label,value,Icon])=><GlassPanel key={label} className="sc-metric">
      <div className="am-metric-content"><Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value ?? '—'}</strong></span></div>
    </GlassPanel>)}</div>
    <p className="sc-note">Staff counts use existing administrator and sales records, including pending and inactive records. Custom templates have preview-only assignments. Configuration never changes session grants.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="am-filters">
        <label className="sc-search"><Search size={18}/><input aria-label="Search role templates" placeholder="Search role name or reference" value={query.search ?? ''} onChange={e=>update({search:e.target.value})}/></label>
        <label>Status<select aria-label="Status" value={query.status ?? ''} onChange={e=>update({status:e.target.value as RoleQuery['status']})}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
        <label>Classification<select aria-label="Classification" value={query.kind ?? ''} onChange={e=>update({kind:e.target.value as RoleQuery['kind']})}>
          <option value="">All templates</option><option value="system">System</option><option value="custom">Custom</option></select></label>
        <label>Sort<select aria-label="Sort" value={(query.sort ?? 'reference')+':'+(query.direction ?? 'asc')} onChange={e=>{
          const [sort,direction]=e.target.value.split(':');update({sort:sort as RoleQuery['sort'],direction:direction as RoleQuery['direction']})
        }}>{(['reference','name','updatedAt'] as const).flatMap(s=>(['asc','desc'] as const).map(d=>
          <option key={s+d} value={s+':'+d}>{({reference:'Reference',name:'Name',updatedAt:'Updated'})[s]} · {d==='asc'?'Ascending':'Descending'}</option>))}</select></label>
        <button className="sc-button" onClick={()=>{const next=initialRoleNavigation();setQuery(next.query);setNavigation(next)}}>Clear filters</button>
      </div>
      <div className="sc-count" aria-live="polite">{data?data.total+' templates found':'Loading templates…'}</div>
      {!data?<ResourceStatus status={resource.state.status==='error'?'error':'loading'} retry={resource.retry}/>:
        !data.total?<div className="sc-empty"><h3>No role templates found</h3><p>Adjust the filters.</p></div>:<>
        <div className="sc-table-scroll"><table className="sc-table"><thead><tr>
          {['Role template','Reference','Class / scope','Permissions','Assigned staff','Status','Updated','Details'].map(c=><th key={c} scope="col">{c}</th>)}
        </tr></thead><tbody>{data.items.map(r=><tr key={r.id}>
          <td><div className="sc-person"><span><strong>{r.name}</strong><small>{r.description}</small></span></div></td>
          <td data-label="Reference">{r.reference}</td><td data-label="Class / scope">{r.system?'System':'Custom'} · {scopeLabel(r.grants)}</td>
          <td data-label="Permissions">{r.grants.length}</td><td data-label="Assigned staff">{r.assigned}</td>
          <td data-label="Status"><Badge active={r.active}/></td><td data-label="Updated">{r.updatedAt?transactionDate(r.updatedAt):'Unavailable'}</td>
          <td><SiteLink aria-label={'View role '+r.name} href={pathFor(r.id)} onClick={remember}><ArrowRight size={16}/></SiteLink></td>
        </tr>)}</tbody></table></div>
        <div className="sc-pagination"><span>Page {data.page} of {data.pages} · {data.total} templates</span>
          <label>Rows<select value={query.size ?? 10} onChange={e=>update({size:Number(e.target.value)})}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={data.page<=1} onClick={()=>update({page:data.page-1})}>Previous</button>
          <button disabled={data.page>=data.pages} onClick={()=>update({page:data.page+1})}>Next</button></div></>}
    </GlassPanel>
  </section>
}
function RoleHistory({service,id,revision}:{service:RoleManagement;id:string;revision:number}) {
  const load=useCallback((signal:AbortSignal)=>service.history(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  if(resource.state.status!=='success') return <ResourceStatus status={resource.state.status} retry={resource.retry}/>
  if(!resource.state.data.length) return <p>No role changes recorded.</p>
  return <div className="sc-admin-feed">{resource.state.data.map(e=><article key={e.id}>
    <strong>{e.action} · {e.reference}</strong><time dateTime={e.at}>{transactionDate(e.at)}</time>
    <small>Actor · {e.actor==='demo-super_admin'?'Demo Super Admin':e.actor}</small>
    <p>{e.previous ?? '—'} → {e.next ?? '—'}</p><p>Reason · {e.reason}</p>
    <div className="role-diff"><div><strong>Added</strong><p>{e.diff.added.map(g=>g.key+' · '+g.scope).join(', ') || 'None'}</p></div>
      <div><strong>Removed</strong><p>{e.diff.removed.map(g=>g.key+' · '+g.scope).join(', ') || 'None'}</p></div>
      <div><strong>Scope changes</strong><p>{e.diff.scopes.map(g=>g.key+' · '+g.from+' → '+g.to).join(', ') || 'None'}</p></div></div>
    <small>Event {e.id}</small>
  </article>)}</div>
}
function EffectivePreview({service,id,revision}:{service:RoleManagement;id:string;revision:number}) {
  const load=useCallback((signal:AbortSignal)=>service.effectivePreview(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  return <details className="role-session"><summary>Effective permission preview</summary>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      <><p>{resource.state.data.active?'Active template preview':'Inactive template has no effective preview permissions'}.</p>
        <ul>{resource.state.data.grants.map(g=><li key={g.key}>{g.key} · {g.scope}</li>)}</ul>
        <p>Restricted actions · {resource.state.data.restricted.map(g=>g.key).join(', ') || 'None'}</p>
        <p className="sc-note">This preview cannot authorize a request. Resource ownership and assignments must be checked on the server.</p></>}
  </details>
}
function SessionGrants({service}:{service:RoleManagement}) {
  const load=useCallback((signal:AbortSignal)=>service.sessionGrants(signal),[service])
  const resource=usePortalResource(load)
  return <details className="role-session"><summary>Actual current demo session grants</summary>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      <ul>{resource.state.data.map(p=><li key={p}>{p}</li>)}</ul>}</details>
}
export function RoleDetails({service,session,revision,id}:{service:RoleManagement;session:PortalSession;revision:number;id:string}) {
  const [tab,setTab]=useState<'overview'|'permissions'|'staff'|'history'>('overview')
  const load=useCallback((signal:AbortSignal)=>service.get(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  const tabs=([['overview','Overview'],['permissions','Permissions'],['staff','Assigned Staff'],['history','Change History']] as const)
    .filter(([key])=>key!=='history' || hasPermission(session,'roles:history:view'))
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  return <section className="sc-page roles-page">
    <SiteLink className="sc-back" href="/super-admin/roles"><ArrowLeft size={16}/> Back to Roles &amp; Permissions</SiteLink>
    <p className="sc-crumb">Platform / Roles &amp; Permissions / Role Details</p>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      !data?<GlassPanel className="sc-section" interactive={false}><h2>Role unavailable</h2><p>This reference could not be found.</p></GlassPanel>:<>
        <GlassPanel className="sc-client-header" interactive={false}><span className="am-avatar"><Shield size={24}/></span>
          <div><h2>{data.name}</h2><p>{data.reference} · {data.system?'System':'Custom'} template</p></div><Badge active={data.active}/>
          <RoleActions service={service} session={session} role={data}/></GlassPanel>
        <div className="sc-tabs" role="tablist" aria-label="Role details sections">
          {tabs.map(([key,label],i)=><button key={key} id={'role-tab-'+key} role="tab" aria-selected={tab===key} aria-controls="role-panel"
            tabIndex={tab===key?0:-1} onClick={()=>setTab(key)} onKeyDown={e=>{
              if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
              e.preventDefault()
              const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
              setTab(tabs[n][0]);document.getElementById('role-tab-'+tabs[n][0])?.focus()
            }}>{label}</button>)}
        </div>
        <GlassPanel className="sc-section" interactive={false}><div role="tabpanel" id="role-panel" aria-labelledby={'role-tab-'+tab} tabIndex={0}>
          <h3>{tabs.find(t=>t[0]===tab)?.[1]}</h3>
          {tab==='overview'?<><dl className="sc-fields">{[
            ['Role name',data.name],['Reference',data.reference],['Description',data.description],['Category',data.category],
            ['Scope',scopeLabel(data.grants)],['Permissions',String(data.grants.length)],['Assigned staff',String(data.staff.length)],
            ['Updated',data.updatedAt?transactionDate(data.updatedAt):'Unavailable'],['Classification',data.system?'Protected system template':'Custom preview'],
          ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            <p className="sc-note">System templates are protected. Custom templates are simulated and cannot grant login privileges.</p></>:
            tab==='permissions'?<><p className="sc-note">Configured preview permissions. Actual session grants are shown separately.</p>
              <RoleMatrix grants={data.grants} category={data.category} locked={data.system}/><EffectivePreview service={service} id={id} revision={revision}/><SessionGrants service={service}/></>:
            tab==='staff'?<>{!data.staff.length?<p>No staff records assigned to this template.</p>:
              <div className="sc-table-scroll"><table className="sc-table"><thead><tr>{['Staff','Reference','Source','Status'].map(c=><th key={c}>{c}</th>)}</tr></thead>
                <tbody>{data.staff.map(p=><tr key={p.id}><td>{p.name}</td><td data-label="Reference">{p.reference}</td>
                  <td data-label="Source">{p.source}</td><td data-label="Status">{p.status}</td></tr>)}</tbody></table></div>}
              <p className="sc-note">Existing staff relationships only. Assignment previews do not modify staff records.</p></>:
              <><RoleHistory service={service} id={id} revision={revision}/><p className="sc-note">Browser history is editable and is not a secure audit log.</p></>}
        </div></GlassPanel>
      </>}
  </section>
}
