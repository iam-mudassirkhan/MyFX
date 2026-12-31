import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, Gift, Layers3, Search, UsersRound } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { visit } from '../../routing'
import type { PortalSession } from '../domain'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { artworks, categories, type CampaignAction } from '../promotions/catalog'
import { campaigns } from '../promotions/config'
import type { Campaign } from '../promotions/model'
import { hasPermission } from '../permissions'
import type { CampaignFields, createPromotionManagement, PromotionQuery } from './promotionManagement'
import { initialPromotionNavigation } from './promotionNavigation'
import './clients.css'
import './management.css'
import './promotionManagement.css'

type Service=ReturnType<typeof createPromotionManagement>
type Detail=NonNullable<Awaited<ReturnType<Service['detail']>>>
const base='/super-admin/promotions'
const href=(id:string)=>base+'/'+encodeURIComponent(id)
const display=(s:string)=>s.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())
const stamp=(s:string)=>new Date(s).toLocaleString('en-GB',{timeZone:'UTC'})+' UTC'
const names:Record<CampaignAction,string>={create:'Create draft',duplicate:'Duplicate campaign',edit:'Edit campaign',
  terms_version:'Terms version created',request_review:'Submit for publication review',approve_review:'Approve simulated review',
  publish:'Publish campaign',pause:'Pause campaign',resume:'Resume eligible campaign',cancel:'Cancel campaign'}
function Badge({value}:{value:string}) {
  return <span className={'sa-badge '+(value==='active'?'positive':value==='cancelled'||value==='expired'?'negative':'limited')}>{display(value)}</span>
}
function Table({columns,rows}:{columns:string[];rows:{id:string;cells:React.ReactNode[]}[]}) {
  if(!rows.length) return <div className="sc-empty"><h3>No matching records</h3><p>Try clearing your filters.</p></div>
  return <div className="sc-table-scroll" role="region" aria-label={columns[0]+' table'} tabIndex={0}>
    <table className="sc-table"><thead><tr>{columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{rows.map(r=><tr key={r.id}>{r.cells.map((v,i)=><td key={columns[i]} data-label={columns[i]}>{v}</td>)}</tr>)}</tbody></table></div>
}
function Fields({fields}:{fields:[string,React.ReactNode][]}) {
  return <dl className="sc-fields">{fields.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function Artwork({art}:{art:Campaign['artwork']}) {
  return <img className="promo-admin-art" alt="" width={64} height={54}
    src={art==='calendar'?'/foxnance/tool-art/calendar-320.webp':'/foxnance/promotion-art/'+art+'-320.webp'}/>
}
function initialFields(c?:Campaign):CampaignFields {
  if(c) return {title:c.title,description:c.description,category:c.category,artwork:c.artwork,start:c.start,end:c.end,
    visibility:c.visibility,requirements:{...c.requirements},benefit:{...c.benefit},featured:c.featured,conditions:[...c.terms.conditions]}
  const start=new Date(),end=new Date(start.getTime()+30*86400000)
  return {title:'',description:'',category:'Welcome',artwork:'gift',start:start.toISOString(),end:end.toISOString(),
    visibility:'hidden',requirements:{},benefit:{...campaigns[0].benefit},conditions:[...campaigns[0].terms.conditions]}
}
function Editor({service,detail,version,close,saved}:{service:Service;detail?:Detail;version:number;close:()=>void;saved:(id:string)=>void}) {
  const [baseline]=useState(version)
  const [f,set]=useState(()=>initialFields(detail?.campaign)),[reason,setReason]=useState(''),[review,setReview]=useState(false)
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[operation]=useState(()=>crypto.randomUUID())
  const patch=(p:Partial<CampaignFields>)=>set(v=>({...v,...p}))
  const dateInput=(v:string)=>v.replace(/Z$/,'').slice(0,19)
  async function submit() {
    if(busy) return
    if(!f.title.trim() || !f.description.trim() || !f.benefit.description.trim() || !f.conditions.length ||
      !Number.isFinite(Date.parse(f.start)) || !Number.isFinite(Date.parse(f.end)) || Date.parse(f.end)<=Date.parse(f.start) || reason.trim().length<3) {
      setError('Complete all fields, use an end after the start and enter a reason of at least 3 characters.');return
    }
    if(!review){setError('');setReview(true);return}
    setBusy(true)
    try {const id=await service.execute({operationId:operation,expectedVersion:baseline,action:detail?'edit':'create',
      id:detail?.campaign.id,fields:f,reason},new AbortController().signal);saved(id)}
    catch(e){setError(e instanceof Error?e.message:'Unable to save.');setBusy(false)}
  }
  return <Modal drawer className="promo-admin-editor" onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{review?'Review campaign changes':detail?'Edit campaign':'Create campaign draft'}</h2>
    <p>Demonstration configuration only. All schedule inputs use UTC.</p>
    <form onSubmit={e=>{e.preventDefault();void submit()}}>
      {review?<><Fields fields={[['Title',f.title],['Category',f.category],['Schedule',stamp(f.start)+' – '+stamp(f.end)],
        ['Visibility',f.visibility],['Requirements',Object.entries(f.requirements).filter(([,v])=>v).map(([k])=>display(k)).join(', ')||'None'],
        ['Benefit',f.benefit.kind+' · '+f.benefit.description],['Terms',f.conditions.join(' · ')]]}/>
        <p>Saving changes creates a draft or updates the paused/draft campaign. Changed terms create a new version. Existing acceptances remain unchanged.</p></>:
        <div className="promo-editor-fields">
          <fieldset><legend>Campaign information</legend>
            <label>Title<input required maxLength={100} value={f.title} onChange={e=>patch({title:e.target.value})}/></label>
            <label>Description<textarea required maxLength={1000} value={f.description} onChange={e=>patch({description:e.target.value})}/></label>
            <label>Category<select value={f.category} onChange={e=>patch({category:e.target.value as Campaign['category']})}>{categories.map(v=><option key={v}>{v}</option>)}</select></label>
            <label>Artwork<select value={f.artwork} onChange={e=>patch({artwork:e.target.value as Campaign['artwork']})}>{artworks.map(v=><option key={v}>{v}</option>)}</select></label>
            <Artwork art={f.artwork}/>
            <label>Visibility<select value={f.visibility} onChange={e=>patch({visibility:e.target.value as Campaign['visibility']})}><option value="hidden">Hidden</option><option value="public">Public after publication</option></select></label>
            <label className="promo-check-label"><input type="checkbox" checked={!!f.featured} onChange={e=>patch({featured:e.target.checked})}/> Featured</label>
          </fieldset>
          <fieldset><legend>Schedule · UTC</legend>{(['start','end'] as const).map(k=><label key={k}>{display(k)} time (UTC)
            <input type="datetime-local" step="1" required value={dateInput(f[k])} onChange={e=>patch({[k]:e.target.value?e.target.value+'Z':''})}/></label>)}</fieldset>
          <fieldset><legend>Eligibility requirements</legend>{(['kycApproved','activeLiveAccount','activePartner'] as const).map(k=>
            <label key={k} className="promo-check-label"><input type="checkbox" checked={!!f.requirements[k]}
              onChange={e=>patch({requirements:{...f.requirements,[k]:e.target.checked}})}/>{({kycApproved:'Approved KYC',activeLiveAccount:'Active live account',activePartner:'Active partner'})[k]}</label>)}
            <label className="promo-check-label"><input type="checkbox" checked={f.requirements.currency==='USD'} onChange={e=>patch({requirements:{...f.requirements,currency:e.target.checked?'USD':undefined}})}/> USD currency</label>
          </fieldset>
          <fieldset><legend>Non-financial benefit</legend><label>Benefit type<select value={f.benefit.kind} onChange={e=>patch({benefit:{...f.benefit,kind:e.target.value as Campaign['benefit']['kind']}})}>
            <option value="recognition">Recognition</option><option value="access">Access</option></select></label>
            <label>Description<textarea required maxLength={500} value={f.benefit.description} onChange={e=>patch({benefit:{...f.benefit,description:e.target.value}})}/></label></fieldset>
          <fieldset><legend>Demonstration terms</legend><label>Conditions (one per line)<textarea required value={f.conditions.join('\n')} maxLength={3000}
            onChange={e=>patch({conditions:e.target.value.split('\n')})}/></label><p>Versions are assigned on save. Existing accepted terms are retained.</p></fieldset>
        </div>}
      <label>Change reason<textarea required minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
      {error && <p role="alert">{error}</p>}
      <div className="sc-actions"><button type="button" className="sc-button" onClick={review?()=>setReview(false):close}>{review?'Back':'Cancel'}</button>
        <button className="portal-primary" disabled={busy}>{busy?'Saving…':review?'Confirm save':'Review changes'}</button></div>
    </form>
  </Modal>
}
function ActionDialog({service,detail,action,close,saved}:{service:Service;detail:Detail;action:CampaignAction;close:()=>void;saved:(id:string)=>void}) {
  const [baseline]=useState(detail)
  const [reason,setReason]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[op]=useState(()=>crypto.randomUUID())
  async function confirm() {
    if(busy) return
    if(reason.trim().length<3){setError('Enter a reason of at least 3 characters.');return}
    setBusy(true)
    try {saved(await service.execute({operationId:op,expectedVersion:baseline.version,action,id:baseline.campaign.id,reason},new AbortController().signal))}
    catch(e){setError(e instanceof Error?e.message:'Unable to save.');setBusy(false)}
  }
  return <Modal className="sc-management-dialog" onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{names[action]}</h2>
    <p>{detail.campaign.title} · {detail.campaign.id}</p><p>Current effective state · {detail.effective}</p>
    <p>{action==='duplicate'?'Creates a separate hidden draft with its own reference and terms.':action==='request_review'?'Creates a local simulated review request.':action==='approve_review'?'Records a simulated decision. Publishing requires a separate action.':
      'This changes campaign availability according to its schedule and visibility.'} Existing participations and benefits remain unchanged.</p>
    <form className="sc-management-form" onSubmit={e=>{e.preventDefault();void confirm()}}>
      <label>Reason<textarea required minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
      {error && <p role="alert">{error}</p>}<div className="sc-actions"><button type="button" className="sc-button" onClick={close}>Cancel</button>
        <button className="portal-primary" disabled={busy}>{busy?'Saving…':'Confirm'}</button></div>
    </form></Modal>
}
function DuplicateDialog({service,id,revision,close,saved}:{service:Service;id:string;revision:number;close:()=>void;saved:(id:string)=>void}) {
  const load=useCallback((s:AbortSignal)=>service.detail(id,s),[service,id])
  const res=usePortalResource(load,revision,true)
  if(res.state.status==='success' && res.state.data) return <ActionDialog service={service} detail={res.state.data}
    action="duplicate" close={close} saved={saved}/>
  return <Modal onClose={close}><h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Duplicate campaign</h2>
    {res.state.status==='success'?<p>Campaign unavailable.</p>:<ResourceStatus status={res.state.status} retry={res.retry}/>}
    <button className="sc-button" onClick={close}>Cancel</button></Modal>
}
export function PromotionDirectory({service,session,revision,query,setQuery}:{service:Service;session:PortalSession;revision:number;
  query:PromotionQuery;setQuery:React.Dispatch<React.SetStateAction<PromotionQuery>>}) {
  const [term,setTerm]=useState(query.search??''),[create,setCreate]=useState(false),[duplicate,setDuplicate]=useState<string|null>(null)
  const change=useCallback((p:Partial<PromotionQuery>)=>setQuery(q=>({...q,...p})),[setQuery])
  useEffect(()=>{const t=setTimeout(()=>{if(term!==(query.search??''))change({search:term,page:1})},250);return ()=>clearTimeout(t)},[term,query.search,change])
  const load=useCallback((s:AbortSignal)=>service.list(query,s),[service,query])
  const res=usePortalResource(load,revision),data=res.state.status==='success'?res.state.data:null
  return <section className="sc-page deposit-admin promo-admin"><div className="sc-heading"><p className="sc-crumb">
    <SiteLink href="/super-admin/dashboard">Platform dashboard</SiteLink> / Promotions</p><h2>Promotions Management</h2>
    <p>Manage promotional campaigns, scheduling, eligibility requirements and participation activity.</p></div>
    {data && <><div className="sc-metrics promo-admin-metrics">{([['Total Campaigns',data.summary.total,Layers3],
      ['Active Campaigns',data.summary.active,Gift],['Scheduled Campaigns',data.summary.scheduled,CalendarDays],
      ['Pending Participations',data.summary.pending,UsersRound],['Completed Participations',data.summary.completed,UsersRound]] as const)
      .map(([k,v,Icon])=><GlassPanel key={k} className="sc-metric" interactive={false}><Icon size={18}/><span><small>{k}</small><strong>{v??'Unavailable'}</strong></span></GlassPanel>)}</div>
      <p className="sc-note">Active and scheduled counts include public campaigns only. Participation counts cover the registered demo client.</p></>}
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="sc-actions">{hasPermission(session,'promotions:create') && <button className="portal-primary" onClick={e=>{e.currentTarget.focus();setCreate(true)}}>Create campaign</button>}</div>
      <div className="sc-toolbar"><label className="sc-search"><Search size={17}/><input aria-label="Search campaigns" type="search" placeholder="Search title or reference" value={term} onChange={e=>setTerm(e.target.value)}/></label>
        <label>Category<select value={query.category??''} onChange={e=>change({category:e.target.value,page:1})}><option value="">All</option>{categories.map(v=><option key={v}>{v}</option>)}</select></label>
        <label>Status<select value={query.status??''} onChange={e=>change({status:e.target.value,page:1})}><option value="">All</option>{['draft','scheduled','active','paused','expired','cancelled'].map(v=><option key={v} value={v}>{display(v)}</option>)}</select></label>
        <label>Visibility<select value={query.visibility??''} onChange={e=>change({visibility:e.target.value,page:1})}><option value="">All</option><option>public</option><option>hidden</option></select></label>
        <label>Start from (UTC)<input type="date" value={query.from??''} onChange={e=>change({from:e.target.value,page:1})}/></label>
        <label>Start through (UTC)<input type="date" value={query.to??''} onChange={e=>change({to:e.target.value,page:1})}/></label>
        <label>Sort<select value={(query.sort??'title')+(query.desc?'-desc':'-asc')} onChange={e=>{const [sort,d]=e.target.value.split('-');change({sort:sort as PromotionQuery['sort'],desc:d==='desc',page:1})}}>
          {['title','start','status'].flatMap(v=>['asc','desc'].map(d=><option key={v+d} value={v+'-'+d}>{display(v)} · {d}</option>))}</select></label>
        <button className="sc-button" onClick={()=>{setTerm('');setQuery(initialPromotionNavigation())}}>Clear filters</button></div>
      {!data?<ResourceStatus status={res.state.status==='error'?'error':'loading'} retry={res.retry}/>:<>
        <p className="sc-count" aria-live="polite">{data.total} campaigns found</p>
        <Table columns={['Campaign','Reference','Category','Effective status','Visibility','Start UTC','End UTC','Participations','Actions']}
          rows={data.items.map(c=>({id:c.id,cells:[<SiteLink href={href(c.id)}>{c.title}</SiteLink>,c.id,c.category,<Badge value={c.effective}/>,
            c.visibility,stamp(c.start),stamp(c.end),c.count??'Unavailable',<div className="sc-row-actions"><SiteLink href={href(c.id)}>View details</SiteLink>
              {hasPermission(session,'promotions:create') && <button className="sc-button" onClick={e=>{e.currentTarget.focus();setDuplicate(c.id)}}>Duplicate</button>}</div>]}))}/>
        <div className="sc-pagination"><span>Page {data.page} of {data.pages}</span><label>Rows<select value={query.size??10}
          onChange={e=>change({size:Number(e.target.value),page:1})}>{[10,25,50].map(v=><option key={v}>{v}</option>)}</select></label>
          <button disabled={data.page<=1} onClick={()=>change({page:data.page-1})}>Previous</button>
          <button disabled={data.page>=data.pages} onClick={()=>change({page:data.page+1})}>Next</button></div></>}
    </GlassPanel>
    {create && data && <Editor service={service} version={data.version} close={()=>setCreate(false)} saved={id=>{setCreate(false);visit(new URL(href(id),location.origin))}}/>}
    {duplicate && <DuplicateDialog service={service} id={duplicate} revision={revision} close={()=>setDuplicate(null)}
      saved={id=>{setDuplicate(null);visit(new URL(href(id),location.origin))}}/>}
  </section>
}
type Section='overview'|'eligibility'|'terms'|'participations'|'benefits'|'history'
function ParticipationPanel({service,id,benefits}:{service:Service;id:string;benefits:boolean}) {
  const load=useCallback((s:AbortSignal)=>service.participation(id,s),[service,id])
  const res=usePortalResource(load),[search,setSearch]=useState(''),[status,setStatus]=useState(''),[from,setFrom]=useState(''),
    [to,setTo]=useState(''),[desc,setDesc]=useState(true),[page,setPage]=useState(1)
  const rows=(res.state.status==='success'?res.state.data:[]).filter(p=>
    (p.id+' '+p.client).toLowerCase().includes(search.toLowerCase()) && (!status||(benefits?p.benefit?.status:p.status)===status) &&
    (!from||p.acceptedAt.slice(0,10)>=from) && (!to||p.acceptedAt.slice(0,10)<=to))
    .sort((a,b)=>(desc?-1:1)*a.acceptedAt.localeCompare(b.acceptedAt)||a.id.localeCompare(b.id))
  const pages=Math.max(1,Math.ceil(rows.length/10)),current=Math.min(page,pages)
  return <GlassPanel className="sc-section" interactive={false}><h3>{benefits?'Benefit records':'Participation records'}</h3>
    <p>Registered demo client coverage. Benefits are non-financial and remain linked to their original participation.</p>
    <div className="sc-toolbar"><label>Search reference<input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}}/></label>
      <label>Status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">All</option>
        {(benefits?['pending','approved','awarded','expired','revoked']:['requested','pending_review','accepted','active','completed','rejected','cancelled','expired'])
          .map(v=><option key={v} value={v}>{display(v)}</option>)}</select></label>
      <label>From UTC<input type="date" value={from} onChange={e=>{setFrom(e.target.value);setPage(1)}}/></label>
      <label>To UTC<input type="date" value={to} onChange={e=>{setTo(e.target.value);setPage(1)}}/></label>
      <label>Sort<select value={desc?'new':'old'} onChange={e=>{setDesc(e.target.value==='new');setPage(1)}}><option value="new">Newest</option><option value="old">Oldest</option></select></label></div>
    {from && to && from>to?<p role="alert">End date must follow start date.</p>:res.state.status!=='success'?
      <ResourceStatus status={res.state.status} retry={res.retry}/>:<>
      <Table columns={benefits?['Benefit','Participation','Kind','Status','Created UTC','History']:['Participation','Client','Terms','Accepted UTC','Status','History']}
        rows={rows.slice((current-1)*10,current*10).map(p=>({id:p.id,cells:benefits?
          [p.benefit?.id??'Unavailable',p.id,p.benefit?.kind??'Unavailable',p.benefit?.status??'Unavailable',
            p.benefit?stamp(p.benefit.createdAt):'Unavailable',<details><summary>View history</summary>{p.benefit?.history.map(h=><p key={h.status+h.at}>{display(h.status)} · {stamp(h.at)}</p>)}</details>]:
          [p.id,p.client,p.termsVersion,stamp(p.acceptedAt),<Badge value={p.status}/>,
            <details><summary>View history</summary>{p.history.map(h=><p key={h.status+h.at}>{display(h.status)} · {stamp(h.at)}</p>)}</details>]}))}/>
      <div className="sc-pagination"><span>Page {current} of {pages}</span><button disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</button>
        <button disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</button></div></>}
  </GlassPanel>
}
export function PromotionDetails({service,id,session,revision}:{service:Service;id:string;session:PortalSession;revision:number}) {
  const load=useCallback((s:AbortSignal)=>service.detail(id,s),[service,id])
  const res=usePortalResource(load,revision,true),d=res.state.status==='success'?res.state.data:null
  const [section,setSection]=useState<Section>('overview'),[action,setAction]=useState<CampaignAction|null>(null),[saved,setSaved]=useState(false)
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  const done=(next?:string)=>{setAction(null);setSaved(true);if(next && next!==id) visit(new URL(href(next),location.origin));else res.retry()}
  return <section className="sc-page deposit-admin promo-admin"><SiteLink className="sc-back" href={base}>Back to Promotions</SiteLink>
    {res.state.status!=='success'?<ResourceStatus status={res.state.status} retry={res.retry}/>:!d?
      <GlassPanel className="sc-section" interactive={false}><h2>Campaign unavailable</h2></GlassPanel>:<>
      <GlassPanel className="sc-client-header" interactive={false}><div><h2>{d.campaign.title}</h2><p>{id} · {d.campaign.category}</p></div><Badge value={d.effective}/></GlassPanel>
      {saved && <p role="status">Simulated campaign change saved.</p>}
      <div className="sc-tabs" role="group" aria-label="Campaign sections">{(['overview','eligibility','terms','participations','benefits','history'] as const)
        .filter(s=>s==='history'?hasPermission(session,'promotions:history:view'):s==='participations'||s==='benefits'?hasPermission(session,'promotions:participations:view'):true)
        .map(s=><button key={s} aria-pressed={s===section} onClick={()=>setSection(s)}>{s==='terms'?'Terms & Versions':s==='history'?'Administrative History':display(s)}</button>)}</div>
      {section==='overview'?<>
        <GlassPanel className="sc-section" interactive={false}><h3>Campaign overview</h3><p>{d.campaign.description}</p>
          <Fields fields={[['Reference',id],['Category',d.campaign.category],['Artwork',<span><Artwork art={d.campaign.artwork}/> {d.campaign.artwork}</span>],['Configured state',d.campaign.state],
            ['Effective status',d.effective],['Visibility',d.campaign.visibility],['Start',stamp(d.campaign.start)],['End',stamp(d.campaign.end)],
            ['Updated',d.updated?stamp(d.updated):'Unavailable'],
            ['Featured',d.campaign.featured?'Yes':'No'],['Benefit',d.campaign.benefit.kind+' · '+d.campaign.benefit.description],
            ['Publication review',d.review?display(d.review.status):'None']]}/></GlassPanel>
        <GlassPanel className="sc-section" interactive={false}><h3>Campaign actions</h3>
          <p>Publication requires a simulated review followed by a separate publish or resume action. Approval Center promotion rules remain preview-only.</p>
          <div className="sc-actions">{d.actions.map(a=><button key={a} className="sc-button" onClick={e=>{e.currentTarget.focus();setSaved(false);setAction(a)}}>{names[a]}</button>)}</div>
        </GlassPanel></>:section==='eligibility'?<GlassPanel className="sc-section" interactive={false}><h3>Eligibility configuration</h3>
          <Fields fields={Object.entries(d.campaign.requirements).filter(([,v])=>v).map(([k])=>[display(k),'Required'])}/>
          <p>Demo client preview · {display(d.preview.state)}</p>{d.preview.reasons.map(r=><p key={r}>{r}</p>)}
          <p>Requirements-only preview ignores schedule and visibility. It does not grant participation or change client eligibility.</p></GlassPanel>:
        section==='terms'?<GlassPanel className="sc-section" interactive={false}><h3>Terms & Versions</h3>
          {d.terms.map(t=><article className="promo-version" key={t.id}><h4>{t.version} {t.id===d.campaign.terms.id?'· Current':''}</h4>
            <p>{t.id} · {stamp(t.effectiveAt)}</p><ul>{t.conditions.map((c,i)=><li key={i}>{c}</li>)}</ul></article>)}</GlassPanel>:
        section==='history'?<GlassPanel className="sc-section" interactive={false}><h3>Administrative History</h3>
          {d.history?.length?d.history.map(e=><article className="promo-version" key={e.id}><h4>{names[e.action]}</h4>
            <p>{stamp(e.at)} · {e.actor} · Version {e.version}</p><p>{e.reason}</p><details><summary>Change values</summary><pre>{e.previous+' → '+e.next}</pre></details></article>):
            <p>No recorded administrative events.</p>}</GlassPanel>:
        <ParticipationPanel key={section+id} service={service} id={id} benefits={section==='benefits'}/>}
      {action==='edit'?<Editor service={service} detail={d} version={d.version} close={()=>setAction(null)} saved={done}/>:
        action && <ActionDialog service={service} detail={d} action={action} close={()=>setAction(null)} saved={done}/>}
    </>}
  </section>
}
