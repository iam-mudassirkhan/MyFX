import { useCallback, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Copy, Search, UsersRound, UserCheck, UserRound, UserMinus } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { transactionDate } from '../format'
import { useCardTilt } from '../../hooks/useCardTilt'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { salesStatuses, salesStatusLabel, type SalesProfile } from './salesRoster'
import { SalesAction, SalesBadge, SalesHistory } from './SalesTeamActions'
import type { SalesQuery, SalesTeamService } from './salesTeam'
import { initialSalesNavigation, type SalesNavigation } from './salesNavigation'
import './clients.css'
import './salesTeam.css'

const pathFor=(id:string)=>'/super-admin/sales/'+encodeURIComponent(id)
const date=(value:string|null)=>value?transactionDate(value):'Unavailable'
function CopyReference({record}:{record:SalesProfile}) {
  const [message,setMessage]=useState('')
  return <><button type="button" aria-label={'Copy reference '+record.reference} onClick={()=>{
    if(!navigator.clipboard) {setMessage('Copy unavailable');return}
    void navigator.clipboard.writeText(record.reference).then(()=>setMessage('Reference copied'),()=>setMessage('Copy unavailable'))
  }}><Copy size={15}/></button><span className="sc-sr" role="status">{message}</span></>
}
export function SalesDirectory({service,session,revision,navigation,setNavigation}:{
  service:SalesTeamService;session:PortalSession;revision:number;navigation:SalesNavigation
  setNavigation:Dispatch<SetStateAction<SalesNavigation>>
}) {
  const [query,setQuery]=useState(navigation.query)
  const restore=useRef(navigation.scroll)
  const tilt=useCardTilt('.sales-metric')
  const load=useCallback((signal:AbortSignal)=>service.list(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  function update(patch:Partial<SalesQuery>) {
    const next={...query,...patch,page:patch.page ?? 1}
    setQuery(next);setNavigation({query:next,scroll:0})
  }
  const remember=()=>setNavigation({query,scroll:window.scrollY})
  useLayoutEffect(()=>{
    if(resource.state.status==='success' && restore.current) {
      window.scrollTo({top:restore.current,behavior:'instant'});restore.current=0
    }
  },[resource.state])
  const data=resource.state.status==='success'?resource.state.data:null
  const cards=[
    ['Total Representatives',data?.summary.total,UsersRound],['Active Representatives',data?.summary.active,UserCheck],
    ['Assigned Clients',data?.summary.assigned,UserRound],['Unassigned Clients',data?.summary.unassigned,UserMinus],
  ] as const
  return <section className="sc-page sales-page">
    <div className="sc-heading"><div><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Back to dashboard</SiteLink> / Sales Team</p>
      <h2>Sales Team</h2><p>Manage representative profiles and shared client assignments.</p></div>
      <SalesAction service={service} session={session} revision={revision} invite/></div>
    <div className="sc-metrics" ref={tilt}>{cards.map(([label,value,Icon])=><GlassPanel key={label} className="sc-metric sales-metric">
      <div className="am-metric-content"><Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value ?? '—'}</strong></span></div>
    </GlassPanel>)}</div>
    <p className="sc-note">Representative totals include all statuses. Active means eligible for new assignments. Client totals count distinct directory identities across shared assignments
      {data?' · '+data.summary.shared+' service-backed and '+data.summary.simulated+' simulated directory entries':''}. Each client has at most one representative.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="am-filters">
        <label className="sc-search"><Search size={18}/><input aria-label="Search representatives" placeholder="Search name, reference or email" value={query.search ?? ''} onChange={e=>update({search:e.target.value})}/></label>
        <label>Status<select aria-label="Status" value={query.status ?? ''} onChange={e=>update({status:e.target.value as SalesQuery['status']})}>
          <option value="">All statuses</option>{salesStatuses.map(s=><option key={s} value={s}>{salesStatusLabel[s]}</option>)}</select></label>
        <label>Assignment<select aria-label="Assignment" value={query.assignment ?? ''} onChange={e=>update({assignment:e.target.value as SalesQuery['assignment']})}>
          <option value="">All assignments</option><option value="assigned">Has clients</option><option value="unassigned">No clients</option></select></label>
        <label>Sort<select aria-label="Sort" value={(query.sort ?? 'reference')+':'+(query.direction ?? 'asc')} onChange={e=>{
          const [sort,direction]=e.target.value.split(':');update({sort:sort as SalesQuery['sort'],direction:direction as SalesQuery['direction']})
        }}>{(['reference','name','status','clients','createdAt'] as const).flatMap(s=>(['asc','desc'] as const).map(d=>
          <option key={s+d} value={s+':'+d}>{({reference:'Reference',name:'Name',status:'Status',clients:'Client count',createdAt:'Created'})[s]} · {d==='asc'?'Ascending':'Descending'}</option>))}</select></label>
        <button className="sc-button" onClick={()=>{const next=initialSalesNavigation();setQuery(next.query);setNavigation(next)}}>Clear filters</button>
      </div>
      <div className="sc-count" aria-live="polite">{data?data.total+' representatives found':'Loading representatives…'}</div>
      {!data?<ResourceStatus status={resource.state.status==='error'?'error':'loading'} retry={resource.retry}/>:
        !data.total?<div className="sc-empty"><h3>No representatives found</h3><p>Adjust the directory filters.</p></div>:
        <><div className="sc-table-scroll"><table className="sc-table"><thead><tr>
          {['Reference','Representative','Status','Assigned clients','Created / invited','Actions'].map(c=><th key={c} scope="col">{c}</th>)}
        </tr></thead><tbody>{data.items.map(r=><tr key={r.id}>
          <td><SiteLink href={pathFor(r.id)} onClick={remember}>{r.reference}</SiteLink></td>
          <td><div className="sc-person"><span><strong>{r.name}</strong><small>{r.email}</small><small>{r.source==='registered'?'Registered demo identity':'Simulated record'}</small></span></div></td>
          <td data-label="Status"><SalesBadge status={r.status}/></td><td data-label="Assigned clients">{r.clients}</td>
          <td data-label="Created">{date(r.createdAt)}</td>
          <td><div className="sc-row-actions"><SiteLink aria-label={'View representative '+r.name} href={pathFor(r.id)} onClick={remember}><ArrowRight size={16}/></SiteLink>
            <CopyReference record={r}/><SalesAction service={service} session={session} id={r.id} name={r.name} revision={revision} onNavigate={remember}/></div></td>
        </tr>)}</tbody></table></div>
        <div className="sc-pagination"><span>Page {data.page} of {data.pages} · {data.total} results</span>
          <label>Rows<select value={query.size ?? 10} onChange={e=>update({size:Number(e.target.value)})}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={data.page<=1} onClick={()=>update({page:data.page-1})}>Previous</button>
          <button disabled={data.page>=data.pages} onClick={()=>update({page:data.page+1})}>Next</button>
        </div></>}
    </GlassPanel>
  </section>
}
function AssignedClients({service,id,revision}:{service:SalesTeamService;id:string;revision:number}) {
  const [search,setSearch]=useState(''),[page,setPage]=useState(1)
  const load=useCallback((signal:AbortSignal)=>service.assigned(id,{search,page,size:10},signal),[service,id,search,page])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  return <><label className="sales-search-label">Search assigned clients<input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Name, reference or email"/></label>
    {!data?<ResourceStatus status={resource.state.status==='error'?'error':'loading'} retry={resource.retry}/>:
      !data.total?<p>No assigned clients found.</p>:<>
        <div className="sc-table-scroll"><table className="sc-table"><thead><tr>{['Client','Reference','Source','Details'].map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{data.items.map(c=><tr key={c.id}><td>{c.name}</td><td data-label="Reference">{c.reference}</td>
            <td data-label="Source">{c.source==='shared'?'Service-backed':'Simulated'}</td><td><SiteLink href={'/super-admin/users/'+encodeURIComponent(c.id)}>View client <ArrowRight size={14}/></SiteLink></td></tr>)}</tbody></table></div>
        <div className="sc-pagination"><span>Page {data.page} of {data.pages} · {data.total} clients</span>
          <button disabled={data.page<=1} onClick={()=>setPage(data.page-1)}>Previous</button><button disabled={data.page>=data.pages} onClick={()=>setPage(data.page+1)}>Next</button></div>
      </>}
  </>
}
export function SalesDetails({service,session,revision,id}:{service:SalesTeamService;session:PortalSession;revision:number;id:string}) {
  const [tab,setTab]=useState<'overview'|'clients'|'performance'|'history'>('overview')
  const load=useCallback((signal:AbortSignal)=>service.detail(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  const tabs=([['overview','Overview'],['clients','Assigned Clients'],['performance','Performance'],['history','Administrative History']] as const)
    .filter(([key])=>key!=='history' || (hasPermission(session,'sales-team:history:view') && hasPermission(session,'clients:history:view')))
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  return <section className="sc-page sales-page">
    <SiteLink className="sc-back" href="/super-admin/sales"><ArrowLeft size={16}/> Back to Sales Team</SiteLink>
    <p className="sc-crumb">Platform / Sales Team / Representative Details</p>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      !data?<GlassPanel className="sc-section" interactive={false}><h2>Representative unavailable</h2><p>This reference could not be found.</p></GlassPanel>:<>
        <GlassPanel className="sc-client-header" interactive={false}><span className="am-avatar"><UsersRound size={24}/></span>
          <div><h2>{data.representative.name}</h2><p>{data.representative.reference} · {data.representative.email}</p></div>
          <SalesBadge status={data.representative.status}/><SalesAction service={service} session={session} id={id} name={data.representative.name} revision={revision} detail/>
        </GlassPanel>
        <div className="sc-tabs" role="tablist" aria-label="Representative details sections">
          {tabs.map(([key,label],i)=><button key={key} id={'sales-tab-'+key} role="tab" aria-selected={tab===key} aria-controls="sales-panel"
            tabIndex={tab===key?0:-1} onClick={()=>setTab(key)} onKeyDown={e=>{
              if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
              e.preventDefault()
              const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
              setTab(tabs[n][0]);document.getElementById('sales-tab-'+tabs[n][0])?.focus()
            }}>{label}</button>)}
        </div>
        <GlassPanel className="sc-section" interactive={false}><div role="tabpanel" id="sales-panel" aria-labelledby={'sales-tab-'+tab} tabIndex={0}>
          <h3>{tabs.find(t=>t[0]===tab)?.[1]}</h3>
          {tab==='overview'?<><dl className="sc-fields">
            {[
              ['Display name',data.representative.name],['Representative reference',data.representative.reference],
              ['Administrative status',salesStatusLabel[data.representative.status]],
              ['Identity source',data.representative.source==='registered'?'Registered demo identity':'Simulated record'],
              ['Assigned clients',String(data.metrics.assigned)],['Created / invited',date(data.representative.createdAt)],
            ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl><p className="sc-note">Sales identity, partner identity and authentication are separate. Status changes retain existing assignments.</p></>:
          tab==='clients'?<AssignedClients service={service} id={id} revision={revision}/>:
          tab==='performance'?<><dl className="sc-fields">
            {[
              ['Assigned clients',data.metrics.assigned],['Verified assigned clients',data.metrics.verified],
              ['Pending verification',data.metrics.pending],['Clients with active live accounts',data.metrics.activeLive],
              ['Live account coverage unavailable',data.metrics.unknownLive],['Service-backed / simulated',data.metrics.shared+' / '+data.metrics.simulated],
            ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl><p className="sc-note">Distinct assigned clients only. Active live accounts count known coverage. Simulated directory entries may have unknown account coverage. No commission or revenue metrics are calculated.</p></>:
          <><SalesHistory service={service} id={id} revision={revision}/><p className="sc-note">Local browser history can be modified and is not a secure audit log.</p></>}
        </div></GlassPanel>
      </>}
  </section>
}
