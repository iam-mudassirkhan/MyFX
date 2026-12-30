import { useCallback, useEffect, useRef, useState } from 'react'
import { Ellipsis, History, Mail, Pencil, Shield, UserRound, UsersRound } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { transactionDate } from '../format'
import { hasPermission } from '../permissions'
import type { Permission, PortalSession } from '../domain'
import { salesStatuses, salesStatusLabel, salesTransition, validSalesName, fictionalSalesEmail, type SalesStatus } from './salesRoster'
import type { SalesTeamService } from './salesTeam'
import './administratorManagement.css'
import './salesTeam.css'

export function SalesBadge({status}:{status:SalesStatus}) {
  return <span className={'am-badge '+status}>{salesStatusLabel[status]}</span>
}
export function SalesHistory({service,id,revision}:{service:SalesTeamService;id:string;revision:number}) {
  const load=useCallback((signal:AbortSignal)=>service.history(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  if(resource.state.status!=='success') return <ResourceStatus status={resource.state.status} retry={resource.retry}/>
  if(!resource.state.data.length) return <p>No administrative actions recorded.</p>
  return <div className="sc-admin-feed">{resource.state.data.map(e=><article key={e.id}>
    <strong>{{invite:'Invitation created',edit:'Profile updated',status:'Status changed',resend:'Invitation resend recorded',assignment:'Client assignment changed'}[e.action] ?? e.action}</strong>
    <time dateTime={e.at}>{transactionDate(e.at)}</time><small>Actor · {e.actor==='demo-super_admin'?'Demo Super Admin':e.actor}</small>
    {e.clientReference && <p>Client · {e.clientReference}</p>}
    {(e.previous || e.next) && <p>{e.previous ?? '—'} → {e.next ?? '—'}</p>}
    {e.reason && <p>{e.reason}</p>}<small>Event {e.id}</small>
  </article>)}</div>
}
type Mode='menu'|'invite'|'edit'|'status'|'resend'|'assign'|'history'
const titles:Record<Mode,string>={menu:'Manage representative',invite:'Create representative invitation',edit:'Edit representative profile',
  status:'Manage representative status',resend:'Resend invitation',assign:'Manage client assignments',history:'Administrative history'}
const detailPath=(id:string)=>'/super-admin/sales/'+encodeURIComponent(id)
function SalesDialog({service,session,id,initial,revision,close,onNavigate}: {
  service:SalesTeamService;session:PortalSession;id?:string;initial:Mode;revision:number;close:()=>void;onNavigate?:()=>void
}) {
  const [mode,setMode]=useState<Mode>(initial),[review,setReview]=useState(false),[saved,setSaved]=useState(false)
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[reason,setReason]=useState('')
  const [status,setStatus]=useState<SalesStatus>('restricted'),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const [search,setSearch]=useState(''),[clientId,setClientId]=useState(''),[remove,setRemove]=useState(false)
  const operation=useRef(crypto.randomUUID()),submitting=useRef(false)
  const load=useCallback((signal:AbortSignal)=>id?service.detail(id,signal):Promise.resolve(null),[service,id])
  const resource=usePortalResource(load)
  const current=resource.state.status==='success'?resource.state.data?.representative:null
  const candidateLoad=useCallback((signal:AbortSignal)=>mode==='assign'?service.candidates(search,signal):Promise.resolve([]),[service,mode,search])
  const candidates=usePortalResource(candidateLoad)
  const selected=candidates.state.status==='success'?candidates.state.data.find(c=>c.id===clientId):undefined
  const can=(p:Permission)=>hasPermission(session,p)
  useEffect(()=>{document.getElementById('sales-dialog-heading')?.focus()},[mode,review,saved])
  function choose(next:Mode) {
    setMode(next);setReview(false);setSaved(false);setError('');setReason('');setName(current?.name ?? '')
    setEmail('');setSearch('');setClientId('');setRemove(next==='assign' && current?.status!=='active')
    setStatus(current?.status==='active'?'restricted':current?.status==='restricted'?'active':current?.status==='suspended'?'active':'cancelled')
    operation.current=crypto.randomUUID()
  }
  const reasonValid=reason.trim().length>=3 && reason.trim().length<=500
  const valid=mode==='invite'?validSalesName(name) && fictionalSalesEmail(email.trim()) && (!reason.trim() || reasonValid):
    mode==='edit'?!!current && validSalesName(name) && name.trim()!==current.name:
    mode==='status'?!!current && salesTransition(current.status,status) && reasonValid:
    mode==='resend'?current?.status==='pending':
    mode==='assign'?!!current && !!selected && (remove?selected.representative===id:current.status==='active' && selected.representative!==id):false
  async function submit() {
    if(!valid || submitting.current) return
    submitting.current=true;setBusy(true);setError('')
    const signal=new AbortController().signal
    try {
      if(mode==='invite') await service.invite({operationId:operation.current,name,email,reason:reason || undefined},signal)
      else if(!current) throw new Error('Representative unavailable.')
      else if(mode==='assign' && selected) await service.assign({representativeId:current.id,clientId:selected.id,remove,
        expectedVersion:selected.version,expectedRepresentative:selected.representative,operationId:operation.current},signal)
      else {
        const base={operationId:operation.current,expectedVersion:current.version}
        if(mode==='edit') await service.commit(current.id,{...base,action:'edit',name},signal)
        else if(mode==='status') await service.commit(current.id,{...base,action:'status',status,reason},signal)
        else if(mode==='resend') await service.commit(current.id,{...base,action:'resend'},signal)
        else throw new Error('Action unavailable.')
      }
      setSaved(true)
    } catch(e) {setError(e instanceof Error?e.message:'Changes could not be saved.')}
    finally {submitting.current=false;setBusy(false)}
  }
  return <Modal drawer={mode==='menu'||mode==='history'} className="sc-management-dialog sales-dialog" onClose={()=>{if(!busy) close()}}>
    <h2 id="sales-dialog-heading" tabIndex={-1} data-dialog-initial-focus>{saved?'Change saved':review?'Confirm '+(mode==='invite'?'invitation':'change'):titles[mode]}</h2>
    {current && !saved && <p className="sc-note">{current.name} · {current.reference}</p>}
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      id && !current?<p role="alert">Representative unavailable.</p>:
      saved?<div role="status"><p>Saved to the local demo. No login, email or financial changes were made.</p>
        <button className="portal-primary" onClick={close}>Done</button></div>:
      mode==='menu' && current?<div className="sc-management-menu">
        <SiteLink href={detailPath(current.id)} onClick={()=>{onNavigate?.();close()}}><UserRound size={17}/> View details</SiteLink>
        {can('sales-team:edit') && <button onClick={()=>choose('edit')}><Pencil size={17}/> Edit profile</button>}
        {can('sales-team:manage-status') && current.status!=='cancelled' && <button onClick={()=>choose('status')}><Shield size={17}/> Manage status</button>}
        {can('sales-team:assign') && can('clients:assign') && <button onClick={()=>choose('assign')}><UsersRound size={17}/> Manage assignments</button>}
        {can('sales-team:manage-status') && current.status==='pending' && <button onClick={()=>choose('resend')}><Mail size={17}/> Resend invitation</button>}
        {can('sales-team:history:view') && can('clients:history:view') && <button onClick={()=>choose('history')}><History size={17}/> View history</button>}
      </div>:
      mode==='history' && current?<><SalesHistory service={service} id={current.id} revision={revision}/>
        <button onClick={()=>choose('menu')}>Back to actions</button></>:
      review?<div className="am-review">
        {mode==='invite' && <p>{name} · {email}</p>}
        {mode==='edit' && <p>{current?.name} → {name}</p>}
        {mode==='status' && current && <p>{salesStatusLabel[current.status]} → {salesStatusLabel[status]}</p>}
        {mode==='assign' && selected && <><p>{selected.name} · {selected.reference}</p><p>Assignment · {selected.representative ?? 'Unassigned'} → {remove?'Unassigned':current?.name}</p></>}
        {mode==='resend' && <p>Record a resend request only. No email will be delivered.</p>}
        {reason.trim() && <p>Reason · {reason}</p>}
        <p>Only local demo metadata changes. Existing assignments remain when status changes.</p>
        <div className="sc-actions"><button disabled={busy} onClick={()=>setReview(false)}>Back</button>
          <button className="portal-primary" disabled={busy} onClick={()=>void submit()}>{busy?'Saving…':'Confirm '+(mode==='invite'?'invitation':'change')}</button></div>
      </div>:
      <form className="sc-management-form" onSubmit={e=>{e.preventDefault();if(valid) setReview(true)}}>
        {(mode==='invite'||mode==='edit') && <label>Display name<input required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>}
        {mode==='invite' && <><label>Fictional email<input type="email" required maxLength={254} placeholder="name@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <p>Use example.com, example.org, example.net or a .test address. No email or credentials will be created.</p></>}
        {mode==='status' && current && <><p>Current status <SalesBadge status={current.status}/></p>
          <label>Proposed status<select aria-label="Proposed status" value={status} onChange={e=>setStatus(e.target.value as SalesStatus)}>
            {salesStatuses.filter(s=>salesTransition(current.status,s)).map(s=><option key={s} value={s}>{salesStatusLabel[s]}</option>)}</select></label>
          <p>Existing assignments and authentication remain unchanged.</p></>}
        {(mode==='status'||mode==='invite') && <label>{mode==='invite'?'Reason (optional)':'Required reason'}
          <textarea required={mode==='status'} minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
        {mode==='resend' && <p>Record a simulated resend. No email will be delivered.</p>}
        {mode==='assign' && <><label>Assignment action<select aria-label="Assignment action" value={remove?'remove':'assign'} onChange={e=>{setRemove(e.target.value==='remove');setClientId('')}}>
          <option value="assign" disabled={current?.status!=='active'}>Assign or reassign</option><option value="remove">Unassign</option></select></label>
          <label>Search clients<input value={search} onChange={e=>{setSearch(e.target.value);setClientId('')}} placeholder="Name, reference or email"/></label>
          {candidates.state.status!=='success'?<ResourceStatus status={candidates.state.status} retry={candidates.retry}/>:
            <label>Client<select aria-label="Client" value={clientId} onChange={e=>setClientId(e.target.value)} required>
              <option value="">Select client</option>{candidates.state.data.filter(c=>!remove || c.representative===id).map(c=>
                <option key={c.id} value={c.id}>{c.name} · {c.reference} · {c.representative?'Assigned':'Unassigned'}</option>)}</select></label>}
          {selected && <p>Current assignment · {selected.representative ?? 'Unassigned'}</p>}
          {current?.status!=='active' && <p>This representative is ineligible for new assignments. Existing clients can be unassigned.</p>}
        </>}
        <div className="sc-actions"><button type="button" onClick={close}>Cancel</button>
          <button className="portal-primary" disabled={!valid}>Review {mode==='invite'?'invitation':'change'}</button></div>
      </form>}
    {error && <div role="alert"><p>{error}</p>{error.includes('changed') && <button onClick={()=>{resource.retry();candidates.retry();choose('menu')}}>Refresh and review</button>}</div>}
  </Modal>
}
export function SalesAction({service,session,id,name,revision,invite=false,detail=false,onNavigate}: {
  service:SalesTeamService;session:PortalSession;id?:string;name?:string;revision:number;invite?:boolean;detail?:boolean;onNavigate?:()=>void
}) {
  const [open,setOpen]=useState(false)
  const trigger=useRef<HTMLButtonElement>(null)
  const close=()=>{setOpen(false);window.requestAnimationFrame(()=>trigger.current?.focus())}
  if(!hasPermission(session,invite?'sales-team:invite':'sales-team:view')) return null
  return <><button ref={trigger} className={invite||detail?'portal-primary':'sc-manage-trigger'} type="button"
    aria-label={invite?'Create representative':'Manage representative '+name} onClick={()=>setOpen(true)}>
    {invite?<><UserRound size={16}/> Create representative</>:detail?<><Shield size={16}/> Manage representative</>:<Ellipsis size={18}/>}</button>
    {open && <SalesDialog service={service} session={session} id={id} initial={invite?'invite':'menu'} revision={revision} close={close} onNavigate={onNavigate}/>}</>
}
