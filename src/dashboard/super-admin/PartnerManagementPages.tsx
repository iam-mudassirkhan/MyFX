import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Copy, Filter, Handshake, Network, Search, UsersRound, Wallet } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalSession } from '../domain'
import { money, transactionDate } from '../format'
import { hasPermission } from '../permissions'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { partnerActionLabels, type PartnerAction, type PartnerQuery, type createPartnerManagement } from './partnerManagement'
import { initialPartnerNavigation, type PartnerNavigation } from './partnerNavigation'
import './clients.css'
import './depositManagement.css'
import './management.css'
import './partnerManagement.css'

type Service=ReturnType<typeof createPartnerManagement>
type Row={id:string;cells:ReactNode[]}
const base='/super-admin/partners'
const path=(id:string)=>base+'/'+encodeURIComponent(id)
const label=(v:string)=>v.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())
const amount=(m:{minor:number;currency:'USD'})=>money(m)+' '+m.currency
function CopyReference({value}:{value:string}) {
  const [feedback,setFeedback]=useState('')
  return <span className="partner-copy"><button className="sc-button" onClick={()=>void (async()=>{
    try {await navigator.clipboard.writeText(value);setFeedback('Copied')}
    catch {setFeedback('Select the reference to copy it manually.')}
  })()}><Copy size={14}/> Copy reference</button><small role="status">{feedback}</small></span>
}
function Badge({value}:{value:string}) {
  return <span className={'sa-badge '+(['Active','Approved','Paid'].includes(value)?'positive':
    ['Rejected','Suspended'].includes(value)?'negative':'limited')}>{label(value)}</span>
}
function Table({columns,rows}:{columns:string[];rows:Row[]}) {
  if(!rows.length) return <div className="sc-empty"><h3>No matching records</h3><p>Try clearing your filters.</p></div>
  return <div className="sc-table-scroll" role="region" aria-label={columns[0]+' table'} tabIndex={0}><table className="sc-table partner-admin-table"><thead><tr>
    {columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id}>
      {r.cells.map((c,i)=><td key={columns[i]} data-label={columns[i]}>{c}</td>)}</tr>)}</tbody></table></div>
}
function Pagination({page,pages,size,change}:{page:number;pages:number;size:number;change:(q:Partial<PartnerQuery>)=>void}) {
  return <div className="sc-pagination"><span>Page {page} of {pages}</span>
    <label>Rows<select value={size} onChange={e=>change({size:Number(e.target.value),page:1})}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
    <button disabled={page<=1} onClick={()=>change({page:page-1})}>Previous</button>
    <button disabled={page>=pages} onClick={()=>change({page:page+1})}>Next</button></div>
}
function Filters({query,apply,close,statuses,section}:{query:PartnerQuery;apply:(q:PartnerQuery)=>void;close:()=>void;statuses:string[];section?:string}) {
  const [draft,set]=useState(query),[error,setError]=useState('')
  const patch=(p:Partial<PartnerQuery>)=>set(q=>({...q,...p}))
  return <Modal drawer className="sc-filter-drawer" onClose={close}><h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Partner filters</h2>
    <form onSubmit={e=>{e.preventDefault();if(draft.from && draft.to && draft.from>draft.to){setError('End date must follow start date.');return}
      apply({...draft,page:1});close()}}>
      <label>Status<select value={draft.status??''} onChange={e=>patch({status:e.target.value})}><option value="">All statuses</option>
        {statuses.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>From UTC<input type="date" value={draft.from??''} onChange={e=>patch({from:e.target.value})}/></label>
      <label>To UTC<input type="date" value={draft.to??''} onChange={e=>patch({to:e.target.value})}/></label>
      {section==='referrals' && <label>Sample indicator<select value={draft.flag??''} onChange={e=>patch({flag:e.target.value})}>
        <option value="">All</option>{['verified','funded','active'].map(v=><option key={v} value={v}>{label(v)}</option>)}</select></label>}
      {section==='commissions' && <label>Category<select value={draft.category??''} onChange={e=>patch({category:e.target.value})}>
        <option value="">All</option><option>Referral</option><option>Activity</option></select></label>}
      {error && <p role="alert">{error}</p>}<div className="sc-actions"><button type="button" onClick={()=>set(initialPartnerNavigation())}>Reset filters</button>
        <button className="portal-primary">Apply filters</button></div></form></Modal>
}
function Toolbar({query,change,statuses,section}:{query:PartnerQuery;change:(q:Partial<PartnerQuery>)=>void;statuses:string[];section?:string}) {
  const [term,setTerm]=useState(query.search??''),[filters,setFilters]=useState(false)
  useEffect(()=>{const timer=setTimeout(()=>{if(term!==(query.search??'')) change({search:term,page:1})},250)
    return ()=>clearTimeout(timer)},[term,query.search,change])
  return <><div className="sc-toolbar"><label className="sc-search"><Search size={18}/><input aria-label="Search partners" type="search"
    placeholder="Search name or reference" value={term} onChange={e=>setTerm(e.target.value)}/></label>
    <label>Sort<select value={(query.sort??'reference')+':'+(query.direction??'asc')} onChange={e=>{const [sort,direction]=e.target.value.split(':');change({sort:sort as PartnerQuery['sort'],direction:direction as PartnerQuery['direction'],page:1})}}>
      {(['reference','name','date','status'] as const).flatMap(s=>(['asc','desc'] as const).map(d=><option key={s+d} value={s+':'+d}>{label(s)} · {d}</option>))}</select></label>
    <button className="sc-button" onClick={e=>{e.currentTarget.focus();setFilters(true)}}><Filter size={16}/> Filters</button></div>
    {(query.status || query.from || query.to || query.flag || query.category || query.search) &&
      <button className="sc-button" onClick={()=>{setTerm('');change(initialPartnerNavigation())}}>Clear filters</button>}
    {filters && <Filters query={query} apply={q=>{setTerm(q.search??'');change(q)}} close={()=>setFilters(false)} statuses={statuses} section={section}/>}</>
}
export function PartnerDirectory({service,navigation,setNavigation,revision}:{service:Service;navigation:PartnerNavigation
  setNavigation:React.Dispatch<React.SetStateAction<PartnerNavigation>>;revision:number}) {
  const load=useCallback((s:AbortSignal)=>service.list(navigation,s),[service,navigation])
  const res=usePortalResource(load,revision),data=res.state.status==='success'?res.state.data:null
  const change=useCallback((q:Partial<PartnerQuery>)=>setNavigation(v=>({...v,...q})),[setNavigation])
  return <section className="sc-page deposit-admin partner-admin"><div className="sc-heading"><p className="sc-crumb">
    <SiteLink href="/super-admin/dashboard">Platform dashboard</SiteLink> / IB & Partners</p><h2>IB & Partners</h2>
    <p>Monitor introducing brokers, referrals, affiliate networks and commission activity.</p></div>
    {data && <>
      <div className="sc-metrics partner-metrics">{([['Total Partners',data.summary.total,Handshake],['Active Partners',data.summary.active,Network],
        ['Referred Clients',data.summary.referrals,UsersRound],['Approved Commission Amount',amount({minor:data.summary.approved,currency:'USD'}),Wallet]] as const).map(([k,v,Icon])=>
        <GlassPanel key={k} className="sc-metric" interactive={false}><Icon size={20}/><span><small>{k}</small><strong>{v}</strong></span></GlassPanel>)}</div>
      <p className="sc-note">One shared demo partner profile. Referrals count distinct direct references. Approved amounts exclude paid and pending commissions.</p>
      </>}
      <GlassPanel className="sc-table-panel" interactive={false}><Toolbar query={navigation} change={change}
        statuses={['Not enrolled','Pending','Active','Restricted','Rejected','Suspended']}/>
        {!data?<ResourceStatus status={res.state.status==='error'?'error':'loading'} retry={res.retry}/>:<>
        <p className="sc-count" aria-live="polite">{data.total} {data.total===1?'partner':'partners'} found</p>
        <Table columns={['Partner reference','Name','Referral code','Status','Referred clients','Affiliates','Enrolled','Actions']}
          rows={data.items.map(p=>({id:p.id,cells:[<SiteLink href={path(p.id)}>{p.id}</SiteLink>,p.name,p.code||'Unavailable',
            <Badge value={p.status}/>,p.referrals,p.affiliates,p.enrolled.slice(0,10),<div className="sc-row-actions">
              <SiteLink href={path(p.id)}>View <ArrowRight size={14}/></SiteLink><CopyReference value={p.id}/></div>]}))}/>
        <Pagination page={data.page} pages={data.pages} size={navigation.size??10} change={change}/>
      </>}</GlassPanel>
  </section>
}
function ManageDialog({service,id,detail,action,close,saved}:{service:Service;id:string;detail:NonNullable<Awaited<ReturnType<Service['detail']>>>;action:PartnerAction;close:()=>void;saved:()=>void}) {
  const [reason,setReason]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const [baseline]=useState(detail)
  const [operationId]=useState(()=>crypto.randomUUID())
  async function submit() {
    if(busy) return
    if(reason.trim().length<8 || reason.trim().length>500){setError('Enter a reason of 8–500 characters.');return}
    setBusy(true)
    try {await service.manage(id,{operationId,expectedVersion:baseline.version,sourceRevision:baseline.revision,action,reason},new AbortController().signal);saved()}
    catch(e){setError(e instanceof Error?e.message:'Unable to save.');setBusy(false)}
  }
  return <Modal className="sc-management-dialog" onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{partnerActionLabels[action]}</h2>
    <p>Partner {id} · Source status {baseline.profile.status}</p><p>Administrative state at opening · {label(baseline.review)}</p>
    <p>This records private simulated management metadata. Partner access, commissions and balances remain unchanged.</p>
    <form className="sc-management-form" onSubmit={e=>{e.preventDefault();void submit()}}><label>{action==='note'?'Private note':'Reason'}
      <textarea required minLength={8} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
      {error && <p role="alert">{error}</p>}<div className="sc-actions"><button type="button" className="sc-button" disabled={busy} onClick={close}>Cancel</button>
        <button className="portal-primary" disabled={busy}>Confirm</button></div></form>
  </Modal>
}
type Section='overview'|'referrals'|'network'|'commissions'|'campaigns'|'history'
function SectionPanel({service,id,section,revision}:{service:Service;id:string;section:Exclude<Section,'overview'>;revision:number}) {
  const [query,setQuery]=useState<PartnerQuery>(initialPartnerNavigation)
  const change=useCallback((q:Partial<PartnerQuery>)=>setQuery(v=>({...v,...q})),[])
  const load=useCallback(async(signal:AbortSignal)=>{
    if(section==='referrals') return {kind:'referrals' as const,data:await service.referrals(id,query,signal)}
    if(section==='network') return {kind:'network' as const,data:await service.network(id,query,signal)}
    if(section==='commissions') return {kind:'commissions' as const,data:await service.commissions(id,query,signal)}
    if(section==='campaigns') return {kind:'campaigns' as const,data:await service.campaigns(id,signal)}
    return {kind:'history' as const,data:await service.history(id,signal)}
  },[service,id,section,query])
  const res=usePortalResource(load,revision)
  const result=res.state.status==='success'?res.state.data:null
  const titles={referrals:'Referred Clients',network:'Affiliate Network',commissions:'Commissions',campaigns:'Campaigns',history:'Administrative History'}
  const statuses=section==='referrals'?['Active','Inactive']:section==='network'?['Active','Pending']:['Pending','Approved','Paid','Rejected']
  let columns:string[]=[],rows:Row[]=[]
  if(result?.kind==='referrals' && result.data) {
    columns=['Referral','Partner','Campaign','Date UTC','Verified','Funded','Activity']
    rows=result.data.items.map(c=>({id:c.id,cells:[c.id,c.partner,c.campaign,transactionDate(c.date),c.verified?'Yes':'No',c.funded?'Yes':'No',c.active?'Active':'Inactive']}))
  } else if(result?.kind==='network' && result.data) {
    columns=['Affiliate','Name','Parent','Status','Joined','Reported referrals']
    rows=result.data.items.map(a=>({id:a.id,cells:[a.id,a.name,a.parent,<Badge value={a.status}/>,transactionDate(a.date),a.referrals]}))
  } else if(result?.kind==='commissions' && result.data) {
    columns=['Reference','Source event','Referral','Category','Amount','Status','History']
    rows=result.data.items.map(c=>({id:c.id,cells:[c.id,c.event,c.client,c.category,amount(c.amount),<Badge value={c.status}/>,
      c.history.length?<details><summary>View history</summary>{c.history.map(e=><p key={e.status}>{e.status} · {transactionDate(e.at)}</p>)}</details>:'Unavailable']}))
  } else if(result?.kind==='campaigns' && result.data) {
    columns=['Reference','Name','Created','Status']
    rows=result.data.map(c=>({id:c.id,cells:[c.id,c.name,transactionDate(c.created),c.active?'Active':'Inactive']}))
  } else if(result?.kind==='history' && result.data) {
    columns=['Action','Actor','Time UTC','State change','Private reason']
    rows=result.data.map(e=>({id:e.id,cells:[partnerActionLabels[e.action],e.actor,transactionDate(e.at),label(e.previous)+' → '+label(e.next),e.reason]}))
  }
  const paged= result?.kind==='referrals'||result?.kind==='network'||result?.kind==='commissions'?result.data:null
  return <GlassPanel className="sc-section" interactive={false}><h3>{titles[section]}</h3>
    {section==='referrals' && <p>Masked sample referrals. Verification, funding and activity are simulated indicators. Funding is not proof of a settled deposit.</p>}
    {section==='network' && <p>Direct affiliates only. Referral counts are source-reported.</p>}
    {section==='commissions' && <p>Recorded demo lifecycle. Paid records are historical and cannot initiate payment.</p>}
    {section==='history' && <p>Private administrative metadata, visible to authorized staff only.</p>}
    {['referrals','network','commissions'].includes(section) && <Toolbar query={query} change={change} statuses={statuses} section={section}/>}
    {!result?<ResourceStatus status={res.state.status==='error'?'error':'loading'} retry={res.retry}/>:!result.data?<p>Partner data unavailable.</p>:<Table columns={columns} rows={rows}/>}
    {paged && <Pagination page={paged.page} pages={paged.pages} size={query.size??10} change={change}/>}
  </GlassPanel>
}
export function PartnerDetails({service,id,session,revision}:{service:Service;id:string;session:PortalSession;revision:number}) {
  const load=useCallback((s:AbortSignal)=>service.detail(id,s),[service,id])
  const res=usePortalResource(load,revision,true),data=res.state.status==='success'?res.state.data:null
  const [section,setSection]=useState<Section>('overview'),[action,setAction]=useState<PartnerAction|null>(null),[saved,setSaved]=useState(false)
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  return <section className="sc-page deposit-admin partner-admin"><SiteLink className="sc-back" href={base}><ArrowLeft size={16}/> Back to IB & Partners</SiteLink>
    {res.state.status!=='success'?<ResourceStatus status={res.state.status} retry={res.retry}/>:!data?
      <GlassPanel className="sc-section" interactive={false}><h2>Partner unavailable</h2><p>This reference could not be resolved.</p></GlassPanel>:<>
      <GlassPanel className="sc-client-header" interactive={false}><div><h2>{data.profile.name}</h2><p>{id} · Registered demo profile</p></div>
        <Badge value={data.profile.status}/></GlassPanel>
      {saved && <p role="status">Simulated administrative change saved.</p>}
      <div className="sc-tabs" role="group" aria-label="Partner sections">{(['overview','referrals','network','commissions','campaigns','history'] as const)
        .filter(s=>s!=='history'||hasPermission(session,'partners:history:view')).map(s=><button key={s} aria-pressed={section===s} onClick={()=>setSection(s)}>
          {s==='referrals'?'Referred Clients':s==='network'?'Affiliate Network':s==='history'?'Administrative History':label(s)}</button>)}</div>
      {section==='overview'?<>
        <GlassPanel className="sc-section" interactive={false}><h3>Partner overview</h3>
          <dl className="sc-fields">{[['Reference',id],['Referral code',data.profile.code||'Unavailable'],['Enrollment date',data.profile.enrolled],
            ['Source status',data.profile.status],['Administrative state',label(data.review)],['Referred clients',String(data.referrals)],
            ['Direct affiliates',String(data.affiliates)],['Pending',amount({minor:data.sums.Pending,currency:'USD'})],
            ['Approved unpaid',amount({minor:data.sums.Approved,currency:'USD'})],['Paid',amount({minor:data.sums.Paid,currency:'USD'})],
            ['Rejected',amount({minor:data.sums.Rejected,currency:'USD'})]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="sc-actions"><SiteLink className="sc-button" href={'/super-admin/users/'+encodeURIComponent(data.ownerId)}>View client {data.ownerReference??''}</SiteLink>
            <CopyReference value={id}/></div>
        </GlassPanel>
        <GlassPanel className="sc-section" interactive={false}><h3>Simulated management</h3><p>Requests record administrative review metadata only. Source status and financial records remain unchanged. Approval Center does not support partner or commission decisions.</p>
          <div className="sc-actions">{data.actions.filter(a=>hasPermission(session,a==='note'?'partners:notes:create':'partners:review'))
            .map(a=><button className="sc-button" key={a} onClick={()=>{setSaved(false);setAction(a)}}>{partnerActionLabels[a]}</button>)}</div></GlassPanel>
      </>:<SectionPanel key={section} service={service} id={id} section={section} revision={revision}/>}
      {action && <ManageDialog service={service} id={id} detail={data} action={action} close={()=>setAction(null)}
        saved={()=>{setAction(null);setSaved(true);res.retry()}}/>}
    </>}
  </section>
}
