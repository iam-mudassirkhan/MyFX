import { useCallback, useEffect, useRef, useState } from 'react'
import { Ellipsis, Shield, FileText, UserRound, History, Copy, Download } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { usePortalResource } from '../usePortalResource'
import { ResourceStatus } from '../ResourceStatus'
import { transactionDate } from '../format'
import { hasPermission } from '../permissions'
import type { PortalSession, Permission } from '../domain'
import type { DirectoryClient } from './clientDirectory'
import { adminStatuses, canTransition, adminActorLabel, type AdminCommand, type AdminStatus,
  type AdminDirectoryQuery, type createClientAdministration } from './clientAdministration'
import type { SalesRepresentativeInfo } from './salesRoster'
import './management.css'

export type Administration = ReturnType<typeof createClientAdministration>
type Mode = 'menu' | 'status' | 'note' | 'assign' | 'history' | 'notes'
const label = (s:string) => s[0].toUpperCase()+s.slice(1)
function eventLabel(action:string,next:string|null) {
  if (action==='status') return next==='active'?'Client reactivated':next==='restricted'?'Client restricted':'Client suspended'
  if (action==='assign') return next?'Sales representative assigned':'Sales representative removed'
  return action==='note'?'Internal note added':label(action)
}
export function AdminBadge({status}: {status:AdminStatus}) {
  return <span className={'sc-admin-badge '+status}>{label(status)}</span>
}
function Feed({admin,id,kind,revision}: {admin:Administration;id:string;kind:'notes'|'history';revision:number}) {
  const load=useCallback(async (signal:AbortSignal)=>kind==='notes'
    ? {kind:'notes' as const,items:await admin.notes(id,signal)}
    : {kind:'history' as const,items:await admin.history(id,signal)},[admin,id,kind])
  const resource=usePortalResource(load,revision,true)
  if(resource.state.status!=='success') return <ResourceStatus status={resource.state.status} retry={resource.retry}/>
  const data=resource.state.data
  if(!data.items.length) return <p>{kind==='notes'?'No internal notes yet.':'No administrative actions recorded.'}</p>
  return data.kind==='notes' ? <div className="sc-admin-feed">{data.items.map(n=><article key={n.id}>
    <strong>{adminActorLabel(n.author)}</strong><time>{transactionDate(n.at)}</time><p>{n.text}</p></article>)}</div> :
    <div className="sc-admin-feed">{data.items.map(e=><article key={e.id}><strong>{eventLabel(e.action,e.next)} · {adminActorLabel(e.actor)}</strong>
      <time>{transactionDate(e.at)}</time>{(e.previous || e.next) && <p>{e.previous ?? 'Unassigned'} → {e.next ?? 'Unassigned'}</p>}{e.reason && <p>{e.reason}</p>}
      <small>Event {e.id}</small></article>)}</div>
}
function RepresentativePicker({admin,value,selected,change}: {admin:Administration;value:string;selected:SalesRepresentativeInfo|null;change:(id:string)=>void}) {
  const [search,setSearch]=useState('')
  const load=useCallback((signal:AbortSignal)=>admin.representatives('',signal),[admin])
  const resource=usePortalResource(load)
  const matches=resource.state.status==='success'?resource.state.data.filter(r=>r.status==='active' &&
    (r.name+' '+r.reference).toLowerCase().includes(search.trim().toLowerCase())):[]
  const current=resource.state.status==='success'?resource.state.data.find(r=>r.id===value):selected
  return <>
    <label>Search representatives<input value={search} onChange={e=>setSearch(e.target.value)}/></label>
    {resource.state.status!=='success' ? <ResourceStatus status={resource.state.status} retry={resource.retry}/> :
      <label>Confirm representative<select value={value} onChange={e=>change(e.target.value)}>
        <option value="">Unassigned</option>
        {value && !matches.some(r=>r.id===value) && <option value={value} disabled>{current?.name ?? value}{current?.status!=='active'?' · Ineligible':''}</option>}
        {matches.map(r=><option key={r.id} value={r.id}>{r.name} · {r.reference}</option>)}
      </select></label>}
  </>
}
function Dialog({client,admin,session,revision,close}: {client:DirectoryClient;admin:Administration;session:PortalSession;revision:number;close:()=>void}) {
  const [mode,setMode]=useState<Mode>('menu')
  const [status,setStatus]=useState<AdminStatus>('restricted')
  const [reason,setReason]=useState('')
  const [text,setText]=useState('')
  const [rep,setRep]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [done,setDone]=useState(false)
  const operation=useRef(crypto.randomUUID())
  const submitting=useRef(false)
  const load=useCallback((signal:AbortSignal)=>admin.state(client.id,signal),[admin,client.id])
  // Freeze the reviewed version until the operator explicitly reloads it.
  const state=usePortalResource(load)
  useEffect(()=>{ document.getElementById('dialog-heading')?.focus() },[mode])
  const can=(p:Permission)=>hasPermission(session,p)
  const current=state.state.status==='success'?state.state.data:null
  function choose(next:Mode) {setMode(next);setError('');setDone(false);operation.current=crypto.randomUUID()
    setReason('');setText('');setRep(current?.representative ?? '')
    setStatus(current?.status==='suspended'?'active':current?.status==='restricted'?'suspended':'restricted')}
  async function submit(action:'status'|'note'|'assign') {
    if(!current || submitting.current) return
    submitting.current=true;setBusy(true);setError('')
    const base={operationId:operation.current,expectedVersion:current.version}
    const command:AdminCommand=action==='status'?{...base,action,status,reason}:
      action==='note'?{...base,action,text}:{...base,action,representative:rep || null}
    try {await admin.commit(client.id,command,new AbortController().signal);setDone(true)}
    catch(e) {setError(e instanceof Error?e.message:'Could not save changes.')}
    finally {submitting.current=false;setBusy(false)}
  }
  const title={menu:'Manage client',status:'Manage status',note:'Add internal note',assign:'Sales assignment',history:'Administrative history',notes:'Internal notes'}[mode]
  return <Modal drawer={mode==='history'||mode==='notes'||mode==='menu'} className="sc-management-dialog" onClose={()=>{if(!busy) close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{title}</h2>
    <p className="sc-note">{client.name} · {client.reference}</p>
    {state.state.status!=='success' && <ResourceStatus status={state.state.status} retry={state.retry}/>}
    {current && (done ? <div role="status"><p>Change saved in the local demo.</p><button className="portal-primary" onClick={close}>Done</button></div> :
      mode==='menu' ? <div className="sc-management-menu">
        <SiteLink href={'/super-admin/users/'+encodeURIComponent(client.id)} onClick={close}><UserRound size={17}/> View client</SiteLink>
        <button onClick={()=>{if(navigator.clipboard) void navigator.clipboard.writeText(client.reference).then(close,()=>setError('Copy unavailable.')); else setError('Copy unavailable.')}}><Copy size={17}/> Copy client ID</button>
        {can('clients:manage-status') && <button onClick={()=>choose('status')}><Shield size={17}/> Manage status</button>}
        {can('clients:notes:create') && <button onClick={()=>choose('note')}><FileText size={17}/> Add internal note</button>}
        {can('clients:notes:view') && <button onClick={()=>choose('notes')}><FileText size={17}/> Internal notes</button>}
        {can('clients:assign') && <button onClick={()=>choose('assign')}><UserRound size={17}/> Assign sales representative</button>}
        {can('clients:history:view') && <button onClick={()=>choose('history')}><History size={17}/> Administrative history</button>}
      </div> :
      mode==='notes'||mode==='history' ? <><p>{mode==='notes'?'Staff only. Avoid passwords, identity numbers and payment credentials.':'Local demo history. Records can be changed in browser storage.'}</p>
        <Feed admin={admin} id={client.id} kind={mode} revision={revision}/><button onClick={()=>choose('menu')}>Back to actions</button></> :
      <form onSubmit={e=>{e.preventDefault();void submit(mode)}} className="sc-management-form">
        {mode==='status' && <><p>Current status <AdminBadge status={current.status}/></p>
          <label>Proposed status<select value={status} onChange={e=>setStatus(e.target.value as AdminStatus)}>
            {adminStatuses.filter(s=>canTransition(current.status,s)).map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label>
          <p>This changes the simulated administrative status only. Login, trading and payments remain unchanged.</p>
          <label>Required reason<textarea required minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label></>}
        {mode==='note' && <><p>Staff only. Do not enter passwords, identity numbers or payment credentials.</p>
          <label>Internal note<textarea required minLength={3} maxLength={2000} value={text} onChange={e=>setText(e.target.value)}/></label></>}
        {mode==='assign' && <><p>Current representative · {current.representativeInfo ? current.representativeInfo.name+' · '+current.representativeInfo.status : 'Unassigned'}</p>
          {current.assignedAt && <p>Assigned {transactionDate(current.assignedAt)} · {adminActorLabel(current.assignedBy ?? '')}</p>}
          <RepresentativePicker admin={admin} value={rep} selected={current.representativeInfo} change={setRep}/>
          <p>Confirm this assignment change. It grants no access to client data.</p></>}
        <div className="sc-actions"><button type="button" disabled={busy} onClick={close}>Cancel</button>
          <button className={'portal-primary '+(mode==='status'&&status==='suspended'?'sc-danger':'')} disabled={busy ||
            (mode==='status' && (!canTransition(current.status,status)||reason.trim().length<3)) ||
            (mode==='note' && text.trim().length<3) || (mode==='assign' && rep===(current.representative ?? ''))}>
            {busy?'Saving…':mode==='note'?'Save note':'Confirm change'}</button></div>
      </form>)}
    {error && <div role="alert"><p>{error}</p>{error.includes('changed') && <button onClick={()=>{setError('');state.retry();choose('menu')}}>Refresh and review</button>}</div>}
  </Modal>
}
export function ManageClient({client,admin,session,revision,detail=false}: {client:DirectoryClient;admin:Administration;session:PortalSession;revision:number;detail?:boolean}) {
  const [open,setOpen]=useState(false)
  const trigger=useRef<HTMLButtonElement>(null)
  const close=()=>{setOpen(false);window.requestAnimationFrame(()=>trigger.current?.focus())}
  if(!hasPermission(session,'clients:view')) return null
  return <><button ref={trigger} type="button" className={detail?'portal-primary':'sc-manage-trigger'} aria-label={'Manage client '+client.name}
    onClick={()=>setOpen(true)}>{detail?<><Shield size={16}/> Manage Client</>:<Ellipsis size={18}/>}</button>
    {open && <Dialog client={client} admin={admin} session={session} revision={revision} close={close}/>}</>
}
export function AdministrativeSummary({client,admin,session,revision}: {client:DirectoryClient;admin:Administration;session:PortalSession;revision:number}) {
  const load=useCallback((signal:AbortSignal)=>admin.state(client.id,signal),[admin,client.id])
  const resource=usePortalResource(load,revision,true)
  const current=resource.state.status==='success'?resource.state.data:null
  return <div className="sc-admin-summary">
    {resource.state.status==='success' ? <>
      <span>Administrative status <AdminBadge status={resource.state.data.status}/></span>
      <span>Sales representative · {current?.representativeInfo ? current.representativeInfo.name+' · '+current.representativeInfo.reference+' · '+current.representativeInfo.status : 'Unassigned'}</span>
    </> : <ResourceStatus status={resource.state.status} retry={resource.retry}/>}
    <ManageClient client={client} admin={admin} session={session} revision={revision} detail/>
  </div>
}
export function ExportClients({admin,query,count}: {admin:Administration;query:AdminDirectoryQuery;count:number}) {
  const [open,setOpen]=useState(false), [busy,setBusy]=useState(false), [error,setError]=useState('')
  const lock=useRef(false)
  async function download() {
    if(lock.current) return
    lock.current=true;setBusy(true);setError('')
    try {
      const result=await admin.export(query,new AbortController().signal)
      const url=URL.createObjectURL(new Blob([result.csv],{type:'text/csv;charset=utf-8'}))
      const a=document.createElement('a');a.href=url;a.download=result.filename;a.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);setOpen(false)
    } catch(e) {setError(e instanceof Error?e.message:'Export unavailable.')}
    finally {lock.current=false;setBusy(false)}
  }
  return <><button className="sc-button" onClick={()=>{setError('');setOpen(true)}}><Download size={16}/> Export</button>
    {open && <Modal drawer className="sc-management-dialog" onClose={()=>{if(!busy)setOpen(false)}}>
      <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Export directory</h2>
      <p>CSV · {count} matching records · Simulated data</p>
      <p>Includes client reference, country, verification, administrative status, registration date, account counts, representative reference and source.</p>
      <p>Filters · {Object.entries(query).filter(([k,v])=>!['page','size','sort','direction'].includes(k)&&v) .map(([k,v])=>k+': '+String(v)).join(', ') || 'All clients'}</p>
      {error && <p role="alert">{error}</p>}
      <div className="sc-actions"><button disabled={busy} onClick={()=>setOpen(false)}>Cancel</button>
        <button className="portal-primary" disabled={busy || !count} onClick={()=>void download()}>{busy?'Preparing…':'Confirm CSV export'}</button></div>
    </Modal>}</>
}
