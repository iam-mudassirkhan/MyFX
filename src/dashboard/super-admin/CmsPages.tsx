import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, FileText, Image, Monitor, Pencil, ShieldCheck, Smartphone, Tablet } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { baseline, cmsCatalog, contentIds, fieldDefinitions, isContentId, protectedContent, validateFields,
  type ContentFields, type ContentId } from '../../content/cmsCatalog'
import type { CmsCommand, PageRecord } from '../../content/cmsStore'
import { cmsPagePath, type CmsQuery, type CmsService } from './cmsService'
import './cms.css'

const root='/super-admin/cms'
type Action=CmsCommand['action']
type Confirm={action:Action;version?:string}
const actionNames:Record<Action,string>={create:'Create draft',save:'Save draft',discard:'Discard draft',
  request:'Submit for review',approve:'Approve for publication',reject:'Reject review',publish:'Publish demo version',
  schedule:'Schedule publication',cancel:'Cancel schedule',restore:'Restore as draft'}
function useUnsavedGuard(dirty:boolean,setDirty:(v:boolean)=>void) {
  const current=useRef(location.href)
  useEffect(()=>{current.current=location.href},[])
  useEffect(()=>{
    if(!dirty) {current.current=location.href;return}
    const unload=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    const click=(e:MouseEvent)=>{
      const link=(e.target as Element).closest('a[href]')
      if(!link || (link as HTMLAnchorElement).target==='_blank') return
      if(!window.confirm('Discard unsaved changes?')) {e.preventDefault();e.stopPropagation()}
      else setDirty(false)
    }
    const back=()=>{
      if(!window.confirm('Discard unsaved changes?')) {
        history.pushState(null,'',current.current)
        window.dispatchEvent(new Event('foxnance:navigate'))
      } else setDirty(false)
    }
    window.addEventListener('beforeunload',unload);document.addEventListener('click',click,true)
    window.addEventListener('popstate',back)
    return ()=>{window.removeEventListener('beforeunload',unload);document.removeEventListener('click',click,true);window.removeEventListener('popstate',back)}
  },[dirty,setDirty])
}
function Library({service,revision,q,setQ}:{service:CmsService;revision:number;q:CmsQuery;setQ:(q:CmsQuery)=>void}) {
  const load=useCallback((s:AbortSignal)=>service.list(q,s),[service,q])
  const {state,retry}=usePortalResource(load,revision,true)
  const change=(patch:Partial<CmsQuery>)=>setQ({...q,...patch,page:1})
  return <div className="cms-page"><header className="cms-line"><div className="sc-heading">
    <p className="sc-crumb">Super Admin / Website Content</p><h2>CMS / Website Content</h2>
    <p>Manage website content, review drafts, preview changes and monitor publication activity.</p></div>
    <SiteLink className="sc-button" href={root+'/media'}><Image size={16}/> Media library</SiteLink></header>
    {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:<>
      <div className="cms-kpis">{[['Managed Pages',state.data.summary.pages],['Published Pages',state.data.summary.published],
        ['Draft Changes',state.data.summary.drafts],['Awaiting Review',state.data.summary.review],
        ['Scheduled Publications',state.data.summary.scheduled]].map(([k,v])=>
        <GlassPanel key={k} interactive={false} className="cms-kpi"><FileText size={17}/><span>{k}<strong>{v}</strong></span></GlassPanel>)}</div>
      <p className="sc-note">Published pages include the static baseline. Draft and review counts are pages with an unpublished version.</p>
      <GlassPanel interactive={false} className="cms-panel"><h3>Content library</h3>
        <div className="cms-filters">
          <label>Search<input value={q.search??''} placeholder="Page or route" onChange={e=>change({search:e.target.value})}/></label>
          <label>Category<select value={q.category??''} onChange={e=>change({category:e.target.value})}>
            <option value="">All categories</option>{['Website','Company','Support','Education'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>Content state<select value={q.state??''} onChange={e=>change({state:e.target.value})}>
            <option value="">All states</option><option value="draft">Has draft</option><option value="published">Published only</option></select></label>
          <label>Review state<select value={q.review??''} onChange={e=>change({review:e.target.value})}>
            <option value="">All reviews</option>{['draft','review','approved','rejected','scheduled'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>Updated from UTC<input type="date" value={q.from??''} onChange={e=>change({from:e.target.value})}/></label>
          <label>Updated to UTC<input type="date" value={q.to??''} onChange={e=>change({to:e.target.value})}/></label>
          <label>Sort<select value={(q.sort??'name')+':'+(q.direction??'asc')} onChange={e=>{
            const [sort,direction]=e.target.value.split(':');change({sort:sort as CmsQuery['sort'],direction:direction as CmsQuery['direction']})
          }}>{['name:asc','name:desc','updated:asc','updated:desc'].map(v=><option key={v}>{v}</option>)}</select></label>
          <button className="sc-button" onClick={()=>setQ({})}>Clear filters</button>
        </div>
        {!state.data.items.length?<p className="cms-empty">No content matches these filters.</p>:
          <div className="cms-library">{state.data.items.map(p=><article key={p.id} className="cms-item">
            <div><span className="sa-badge">{p.category}</span><h4>{p.title}</h4><p>{p.route}</p></div>
            <div><small>Published version</small><p>{p.published.startsWith('baseline')?'Baseline':p.published}</p></div>
            <div><small>Draft state</small><p>{p.draft??'No draft'}</p></div>
            <div><small>Last updated</small><p>{p.updated??'No recorded changes'}</p></div>
            <SiteLink className="sc-button" href={cmsPagePath(p.id)}>View content</SiteLink>
          </article>)}</div>}
        <div className="sc-pagination"><span>Page {state.data.page} of {state.data.pages} · {state.data.total} pages</span>
          <button disabled={state.data.page===1} onClick={()=>setQ({...q,page:state.data.page-1})}>Previous</button>
          <button disabled={state.data.page===state.data.pages} onClick={()=>setQ({...q,page:state.data.page+1})}>Next</button>
          <label>Per page <select value={q.size??10} onChange={e=>change({size:Number(e.target.value)})}>
            {[2,5,10].map(v=><option key={v}>{v}</option>)}</select></label></div>
      </GlassPanel>
      <GlassPanel interactive={false} className="cms-panel"><h3>Protected content</h3>
        <p>These areas remain managed in source code.</p><div className="cms-protected">{protectedContent.map(p=>
          <div key={p.title}><ShieldCheck size={16}/><span><strong>{p.title}</strong><small>{p.reason}</small></span></div>)}</div>
      </GlassPanel>
    </>}
  </div>
}
function Confirmation({value,busy,error,onClose,onConfirm}:{value:Confirm;busy:boolean;error:string;onClose:()=>void;
  onConfirm:(extra:Partial<CmsCommand>)=>void}) {
  const ref=useRef<HTMLDialogElement>(null),[reason,setReason]=useState(''),[time,setTime]=useState('')
  useLayoutEffect(()=>{
    const trigger=document.activeElement as HTMLElement|null,dialog=ref.current
    dialog?.showModal()
    return ()=>{dialog?.close();trigger?.focus()}
  },[])
  return <dialog ref={ref} className="cms-dialog" onCancel={e=>{e.preventDefault();if(!busy) onClose()}}>
    <form onSubmit={e=>{e.preventDefault();onConfirm({confirmed:true,reason,version:value.version,
      ...(time?{scheduledAt:new Date(time+'Z').toISOString()}: {})})}}>
      <h2>{actionNames[value.action]}</h2>
      <p>{value.action==='publish'?'This changes the browser-local demo public page. No deployment occurs.':
        value.action==='schedule'?'The approved version will be published locally when the demo app next evaluates the schedule.':
        value.action==='restore'?'A new draft will be created. Published content stays unchanged.':'Confirm this change to the CMS record.'}</p>
      {value.action==='reject' && <label>Rejection reason<textarea required minLength={8} maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
      {value.action==='schedule' && <label>Publication time UTC<input type="datetime-local" required value={time} onChange={e=>setTime(e.target.value)}/></label>}
      {error && <p role="alert">{error}</p>}
      <div className="cms-line"><button type="button" className="sc-button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="portal-primary" disabled={busy}>{busy?'Saving…':'Confirm'}</button></div>
    </form></dialog>
}
function Editor({id,record,currentRevision,busy,onSave,onCancel,setDirty}:{id:ContentId;record:PageRecord;currentRevision:number;busy:boolean;
  onSave:(fields:ContentFields,revision:number)=>Promise<boolean>;onCancel:()=>void;setDirty:(v:boolean)=>void}) {
  const [start]=useState(()=>({...record.draft!.fields})),[fields,setFields]=useState(start)
  const [expected]=useState(record.revision),[errors,setErrors]=useState<Record<string,string>>({})
  const dirty=JSON.stringify(start)!==JSON.stringify(fields)
  useEffect(()=>{setDirty(dirty);return ()=>setDirty(false)},[dirty,setDirty])
  const schema=fieldDefinitions(id)
  async function submit(e:React.FormEvent) {
    e.preventDefault()
    const next:Record<string,string>={}
    for(const k of Object.keys(schema)) {
      try {validateFields(id,{...baseline(id),[k]:fields[k]})} catch(err) {next[k]=(err as Error).message}
    }
    setErrors(next)
    if(!Object.keys(next).length) await onSave(fields,expected)
  }
  return <form className="cms-editor" onSubmit={submit}>
    <h3>Structured content editor</h3><p>Plain text only. Links, artwork and protected content cannot be changed here.</p>
    {currentRevision!==expected && <p role="alert">This page changed in another tab. Your draft cannot overwrite the newer version.</p>}
    {Object.entries(schema).map(([key,field])=><label key={key}>{field.label}
      <textarea value={fields[key]} maxLength={field.max} rows={key==='introduction'?5:3} aria-invalid={!!errors[key]}
        aria-describedby={'cms-error-'+key} onChange={e=>setFields({...fields,[key]:e.target.value})}/>
      <small id={'cms-error-'+key}>{errors[key]??fields[key].length+' / '+field.max}</small></label>)}
    <div className="cms-line"><button type="button" className="sc-button" onClick={()=>{
      if(!dirty || window.confirm('Discard unsaved changes?')) {setDirty(false);onCancel()}
    }}>Close editor</button><button className="portal-primary" disabled={busy}>Save draft</button></div>
  </form>
}
function PreviewPanel({id,revision}:{id:ContentId;revision:number}) {
  const [device,setDevice]=useState<'desktop'|'tablet'|'mobile'>('desktop'),[section,setSection]=useState('')
  return <div className="cms-preview"><div className="cms-line"><div className="cms-devices">
    {([['desktop',Monitor],['tablet',Tablet],['mobile',Smartphone]] as const).map(([v,Icon])=>
      <button key={v} className="sc-button" aria-pressed={device===v} onClick={()=>setDevice(v)}><Icon size={16}/> {v}</button>)}</div>
    <label>Preview scope<select value={section} onChange={e=>setSection(e.target.value)}><option value="">Full page</option>
      {Object.entries(fieldDefinitions(id)).map(([k,f])=><option key={k} value={k}>{f.label}</option>)}</select></label></div>
    <p>Authenticated preview of the saved draft or current published version.</p>
    <div className="cms-frame-wrap"><iframe title={cmsCatalog[id].title+' '+device+' preview'}
      style={{width:device==='mobile'?390:device==='tablet'?768:1280}}
      src={root+'/preview/'+id+'?section='+encodeURIComponent(section)+'&revision='+revision}/></div>
  </div>
}
function Comparison({id,record}:{id:ContentId;record:PageRecord}) {
  const versions=[...record.published,...(record.draft?[record.draft]:[])]
  const [a,setA]=useState(record.published.at(-1)!.id),[b,setB]=useState(record.draft?.id??record.published.at(-1)!.id)
  const left=versions.find(v=>v.id===a)??versions[0],right=versions.find(v=>v.id===b)??versions.at(-1)!
  return <div className="cms-compare"><h3>Compare versions</h3><div className="cms-line">
    {([['From',a,setA],['To',b,setB]] as const).map(([label,value,set])=><label key={label}>{label}
      <select value={value} onChange={e=>set(e.target.value)}>{versions.map(v=><option key={v.id} value={v.id}>{v.id}</option>)}</select></label>)}</div>
    {Object.entries(fieldDefinitions(id)).map(([k,f])=><div key={k}><h4>{f.label} · {left.fields[k]===right.fields[k]?'Unchanged':'Changed'}</h4>
      <div className="cms-compare-grid"><p>{left.fields[k]}</p><p>{right.fields[k]}</p></div></div>)}
  </div>
}
function Details({id,service,session,revision,setDirty}:{id:ContentId;service:CmsService;session:PortalSession;revision:number;setDirty:(v:boolean)=>void}) {
  const load=useCallback((s:AbortSignal)=>service.detail(id,s),[service,id])
  const {state,retry}=usePortalResource(load,revision,true)
  const [tab,setTab]=useState('Overview'),[editRecord,setEditRecord]=useState<PageRecord|null>(null),[confirm,setConfirm]=useState<Confirm|null>(null)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
  const lock=useRef(false)
  const historyLoad=useCallback((s:AbortSignal)=>service.history(id,s),[service,id])
  const history=usePortalResource(historyLoad,revision)
  const can=(p:Parameters<typeof hasPermission>[1])=>hasPermission(session,p)
  async function run(action:Action,extra:Partial<CmsCommand>={}):Promise<PageRecord|null> {
    if(lock.current || state.status!=='success' || !state.data) return null
    lock.current=true;setBusy(true);setError('');setMessage('')
    try {
      const result=await service.execute({page:id,expectedRevision:state.data.record.revision,operationId:crypto.randomUUID(),action,...extra},new AbortController().signal)
      setMessage(actionNames[action]+' completed.');setConfirm(null)
      return result
    } catch(e) {setError(e instanceof Error?e.message:'CMS operation failed.');return null}
    finally {lock.current=false;setBusy(false)}
  }
  if(state.status!=='success') return <ResourceStatus status={state.status} retry={retry}/>
  if(!state.data) return <p role="alert">Content unavailable.</p>
  const {record,meta}=state.data,d=record.draft,p=record.published.at(-1)!
  const ask=(action:Action,version?:string)=>{setError('');setConfirm({action,version})}
  const tabs=['Overview','Content sections','Preview','Version history','Publication review']
  return <div className="cms-page"><SiteLink href={root} className="sc-button">Back to content library</SiteLink>
    <header className="sc-heading"><p className="sc-crumb">CMS / {meta.title}</p><h2>{meta.title}</h2><p>{meta.route} · {meta.category}</p></header>
    <div className="cms-tabs" aria-label="Content sections">{tabs.map(t=><button key={t} className="sc-button" aria-pressed={tab===t}
      onClick={()=>{if(editRecord && !window.confirm('Close the editor and discard unsaved changes?')) return
        setDirty(false);setEditRecord(null);setTab(t)}}>{t}</button>)}</div>
    {message && <p role="status">{message}</p>}{error && !confirm && <p role="alert">{error}</p>}
    <GlassPanel interactive={false} className="cms-panel">
      {tab==='Overview' && <><h3>Content overview</h3><dl className="cms-fields">
        {[['Page reference',id],['Public route',meta.route],['Source',meta.source],['Published version',p.id],
          ['Draft version',d?.id??'None'],['Review state',d?.state??'No draft'],['Last updated',record.events.at(-1)?.at??'Baseline']].map(([k,v])=>
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <a className="sc-button" href={meta.route} target="_blank" rel="noreferrer">Open published public page</a></>}
      {tab==='Content sections' && <><h3>Editable sections</h3>
        {!d && can('cms:edit') && <button className="portal-primary" disabled={busy} onClick={()=>void run('create')}>Create draft</button>}
        {d && !editRecord && can('cms:edit') && <div className="cms-line">
          <button className="sc-button" onClick={()=>setEditRecord(record)}><Pencil size={15}/> Edit draft</button>
          <button className="sc-button" onClick={e=>{e.currentTarget.focus();ask('discard')}}>Discard draft</button></div>}
        {editRecord ? <Editor id={id} record={editRecord} currentRevision={record.revision} busy={busy} setDirty={setDirty} onCancel={()=>setEditRecord(null)}
          onSave={async(fields,expectedRevision)=>{const result=await run('save',{fields,expectedRevision})
            if(result){setDirty(false);setEditRecord(null)} return !!result}}/>:
          <dl className="cms-fields">{Object.entries(fieldDefinitions(id)).map(([k,f])=><div key={k}>
            <dt>{f.label}</dt><dd>{(d??p).fields[k]}</dd></div>)}</dl>}</>}
      {tab==='Preview' && <PreviewPanel id={id} revision={record.revision}/>}
      {tab==='Version history' && <><Comparison key={record.revision} id={id} record={record}/>
        <h3>Published versions</h3>{record.published.slice().reverse().map(v=><div className="cms-line cms-row" key={v.id}>
          <span>{v.id} · {v.at??'Baseline'}</span>{!d && can('cms:edit') && <button className="sc-button" onClick={e=>{e.currentTarget.focus();ask('restore',v.id)}}>Restore as draft</button>}</div>)}
        <h3>Administrative history</h3>{!can('cms:history:view')?<p>History access unavailable.</p>:
          history.state.status!=='success'?<ResourceStatus status={history.state.status} retry={history.retry}/>:
          !history.state.data.length?<p className="cms-empty">No recorded CMS activity.</p>:
          history.state.data.map(e=><div className="cms-row" key={e.id}><strong>{e.action}</strong>
            <p>{e.version} · {e.actor} · {e.at}</p>{e.reason && <p>{e.reason}</p>}</div>)}</>}
      {tab==='Publication review' && <><h3>Publication workflow</h3><p>Review approval and publication are separate simulated actions.</p>
        <p>Current state · <span className="sa-badge">{d?.state??'No draft'}</span></p>
        {d?.scheduledAt && <p>Scheduled UTC · {d.scheduledAt}</p>}
        <div className="cms-line">
          {d && ['draft','rejected'].includes(d.state) && can('cms:edit') && <button className="portal-primary" disabled={busy} onClick={()=>void run('request')}>Submit for review</button>}
          {d?.state==='review' && can('cms:review') && <><button className="portal-primary" onClick={e=>{e.currentTarget.focus();ask('approve')}}>Approve for publication</button>
            <button className="sc-button" onClick={e=>{e.currentTarget.focus();ask('reject')}}>Reject review</button></>}
          {d?.state==='approved' && can('cms:publish') && <><button className="portal-primary" onClick={e=>{e.currentTarget.focus();ask('publish')}}><Check size={16}/> Publish demo version</button>
            <button className="sc-button" onClick={e=>{e.currentTarget.focus();ask('schedule')}}>Schedule publication</button></>}
          {d?.state==='scheduled' && can('cms:publish') && <button className="sc-button" onClick={e=>{e.currentTarget.focus();ask('cancel')}}>Cancel schedule</button>}
        </div><p className="sc-note">The same demo Super Admin can review and publish. Production requires independent reviewers.</p></>}
    </GlassPanel>
    {confirm && <Confirmation value={confirm} busy={busy} error={error} onClose={()=>{setConfirm(null);setError('')}}
      onConfirm={extra=>{void run(confirm.action,{...extra,version:confirm.version})}}/>}
  </div>
}
function Media() {
  const [search,setSearch]=useState(''),[category,setCategory]=useState('')
  return <div className="cms-page"><SiteLink href={root} className="sc-button">Back to content library</SiteLink>
    <div className="sc-heading"><h2>Media library</h2><p>Read-only bundled artwork used by managed pages. Uploads and replacements are unavailable.</p></div>
    <div className="cms-filters"><label>Search assets<input value={search} onChange={e=>setSearch(e.target.value)}/></label>
      <label>Usage category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>
        {['Website','Company','Support','Education'].map(c=><option key={c}>{c}</option>)}</select></label></div>
    <div className="cms-media">{contentIds.filter(id=>(!category || cmsCatalog[id].category===category) &&
      (cmsCatalog[id].title+' '+cmsCatalog[id].asset).toLowerCase().includes(search.toLowerCase())).map(id=>
      <GlassPanel key={id} interactive={false} className="cms-panel"><img src={cmsCatalog[id].asset} alt={cmsCatalog[id].title+' artwork'}/>
        <h3>{cmsCatalog[id].title}</h3><p>{cmsCatalog[id].asset}</p><small>Bundled image · read only</small></GlassPanel>)}</div>
  </div>
}
export function CmsPages({service,session,path,revision}:{service:CmsService;session:PortalSession;path:string;revision:number}) {
  const [q,setQ]=useState<CmsQuery>({}),[dirty,setDirty]=useState(false)
  useUnsavedGuard(dirty,setDirty)
  if(path===root) return <Library service={service} revision={revision} q={q} setQ={setQ}/>
  if(path===root+'/media') return <Media/>
  const id=path.slice(root.length+1)
  if(isContentId(id)) return <Details key={id} id={id} service={service} session={session} revision={revision} setDirty={setDirty}/>
  return <div className="cms-page"><h2>Content unavailable</h2><SiteLink href={root}>Back to content library</SiteLink></div>
}
