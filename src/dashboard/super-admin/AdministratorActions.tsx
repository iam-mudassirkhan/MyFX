import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Ellipsis, Pencil, Shield, UserRound, History, Mail, KeyRound } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { transactionDate } from '../format'
import { hasPermission } from '../permissions'
import type { Permission, PortalSession } from '../domain'
import { administratorStatuses, fictionalEmail, roleTemplates, statusAllowed, statusLabel, templateLabel,
  type Administrator, type AdministratorCommand, type AdministratorStatus, type AdminTemplate,
  type createAdministratorManagement } from './administratorManagement'
import './administratorManagement.css'

export type AdministratorService = ReturnType<typeof createAdministratorManagement>
export function AdministratorBadge({status}:{status:AdministratorStatus}) {
  return <span className={'am-badge '+status}>{statusLabel[status]}</span>
}
export function AdministratorHistory({service,id,revision}:{service:AdministratorService;id:string;revision:number}) {
  const load=useCallback((signal:AbortSignal)=>service.history(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  if(resource.state.status!=='success') return <ResourceStatus status={resource.state.status} retry={resource.retry}/>
  if(!resource.state.data.length) return <p>No administrative actions recorded.</p>
  return <div className="sc-admin-feed">{resource.state.data.map(e=><article key={e.id}>
    <strong>{{invite:'Invitation created',edit:'Profile updated',status:'Status changed',role:'Role assigned',resend:'Invitation resend recorded'}[e.action]}</strong>
    <time dateTime={e.at}>{transactionDate(e.at)}</time><small>Actor · {e.actor==='demo-super_admin'?'Demo Super Admin':e.actor}</small>
    {(e.previous || e.next) && <p>{e.previous ?? '—'} → {e.next ?? '—'}</p>}
    {e.reason && <p>{e.reason}</p>}<small>Event {e.id}</small>
  </article>)}</div>
}

type Mode = 'menu'|'invite'|'edit'|'status'|'role'|'resend'|'history'
const titles:Record<Mode,string>={menu:'Manage administrator',invite:'Create administrator invitation',
  edit:'Edit administrative profile',status:'Manage administrator status',role:'Assign role template',
  resend:'Resend invitation',history:'Administrative history'}
function AdministratorDialog({service,session,id,initial,revision,close}: {
  service:AdministratorService;session:PortalSession;id?:string;initial:Mode;revision:number;close:()=>void
}) {
  const [mode,setMode]=useState<Mode>(initial), [review,setReview]=useState(false)
  const [name,setName]=useState(''), [email,setEmail]=useState(''), [reason,setReason]=useState('')
  const [template,setTemplate]=useState<AdminTemplate>('operations')
  const [status,setStatus]=useState<AdministratorStatus>('restricted')
  const [busy,setBusy]=useState(false), [error,setError]=useState(''), [saved,setSaved]=useState<Administrator|null>(null)
  const operation=useRef(crypto.randomUUID()), submitting=useRef(false)
  const load=useCallback((signal:AbortSignal)=>id?service.get(id,signal):Promise.resolve(null),[service,id])
  // Keep the reviewed version fixed until the operator explicitly refreshes.
  const resource=usePortalResource(load)
  const current=resource.state.status==='success'?resource.state.data:null
  useEffect(()=>{document.getElementById('dialog-heading')?.focus()},[mode,review,saved])
  const can=(p:Permission)=>hasPermission(session,p)
  function choose(next:Mode) {
    setMode(next);setReview(false);setError('');setSaved(null);setReason('')
    setName(current?.name ?? '');setEmail('');setTemplate(current?.template==='support'?'support':'operations')
    setStatus(current?.status==='suspended'?'active':current?.status==='restricted'?'active':
      current?.status==='pending'?'active':'restricted')
    operation.current=crypto.randomUUID()
  }
  const reasonValid=reason.trim().length>=3 && reason.trim().length<=500
  const valid=mode==='invite'?name.trim().length>=2 && fictionalEmail(email.trim()) && (!reason.trim() || reasonValid):
    mode==='edit'?name.trim().length>=2 && name.trim()!==current?.name:
    mode==='status'?!!current && statusAllowed(current.status,status) && reasonValid:
    mode==='role'?!!current && template!==current.template && reasonValid:
    mode==='resend'?current?.status==='pending':false
  async function submit() {
    if(!valid || submitting.current) return
    submitting.current=true;setBusy(true);setError('')
    try {
      const signal=new AbortController().signal
      let result:Administrator
      if(mode==='invite') result=await service.invite({operationId:operation.current,name,email,template,reason:reason || undefined},signal)
      else {
        if(!current) throw new Error('Administrator unavailable.')
        const base={operationId:operation.current,expectedVersion:current.version}
        let command:AdministratorCommand
        if(mode==='edit') command={...base,action:'edit',name}
        else if(mode==='status') command={...base,action:'status',status,reason}
        else if(mode==='role') command={...base,action:'role',template,reason}
        else if(mode==='resend') command={...base,action:'resend'}
        else throw new Error('Action unavailable.')
        result=await service.commit(current.id,command,signal)
      }
      setSaved(result)
    } catch(e) {setError(e instanceof Error?e.message:'Could not save changes.')}
    finally {submitting.current=false;setBusy(false)}
  }
  const title=saved?'Change saved':review?'Confirm '+(mode==='invite'?'invitation':'change'):titles[mode]
  return <Modal drawer={mode==='menu'||mode==='history'} className="sc-management-dialog am-dialog" onClose={()=>{if(!busy) close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{title}</h2>
    {current && !saved && <p className="sc-note">{current.name} · {current.reference}</p>}
    {resource.state.status!=='success' ? <ResourceStatus status={resource.state.status} retry={resource.retry}/> :
      id && !current ? <p role="alert">Administrator unavailable.</p> :
      saved ? <div role="status"><p>Saved in the local demo. No login credentials or email were created.</p>
        {mode==='invite' && <SiteLink href={'/super-admin/admins/'+encodeURIComponent(saved.id)} onClick={close}>View invitation <ArrowRight size={15}/></SiteLink>}
        <button className="portal-primary" onClick={close}>Done</button></div> :
      mode==='menu' && current ? <div className="sc-management-menu">
        <SiteLink href={'/super-admin/admins/'+encodeURIComponent(current.id)} onClick={close}><UserRound size={17}/> View details</SiteLink>
        {!current.protected && <>
          {can('admins:edit') && <button onClick={()=>choose('edit')}><Pencil size={17}/> Edit profile</button>}
          {can('admins:manage-status') && current.status!=='cancelled' && <button onClick={()=>choose('status')}><Shield size={17}/> Manage status</button>}
          {can('admins:assign-role') && current.status!=='cancelled' && <button onClick={()=>choose('role')}><KeyRound size={17}/> Assign role</button>}
          {can('admins:manage-status') && current.status==='pending' && <button onClick={()=>choose('resend')}><Mail size={17}/> Resend invitation</button>}
        </>}
        {can('admins:history:view') && <button onClick={()=>choose('history')}><History size={17}/> View history</button>}
        {current.protected && <p>Super Admin is protected from changes here.</p>}
      </div> :
      mode==='history' && current ? <><p>Local demo history can be changed in browser storage.</p>
        <AdministratorHistory service={service} id={current.id} revision={revision}/>
        <button onClick={()=>choose('menu')}>Back to actions</button></> :
      review ? <div className="am-review">
        <p>{mode==='invite'?name+' · '+email:current?.name}</p>
        {(mode==='invite'||mode==='role') && <p>Role template · {templateLabel(template)}</p>}
        {mode==='edit' && <p>Display name · {current?.name} → {name}</p>}
        {mode==='status' && current && <p>{statusLabel[current.status]} → {statusLabel[status]}</p>}
        {mode==='status' && status==='active' && current?.status==='pending' && <p>Simulated acceptance only. No login is created.</p>}
        {mode==='resend' && <p>Record a resend event only. No email will be delivered.</p>}
        {reason.trim() && <p>Reason · {reason}</p>}
        <p>These changes affect demo metadata only.</p>
        <div className="sc-actions"><button disabled={busy} onClick={()=>setReview(false)}>Back</button>
          <button className={'portal-primary '+(mode==='status'&&status==='suspended'?'sc-danger':'')} disabled={busy} onClick={()=>void submit()}>
            {busy?'Saving…':'Confirm '+(mode==='invite'?'invitation':'change')}</button></div>
      </div> :
      <form className="sc-management-form" onSubmit={e=>{e.preventDefault();if(valid) setReview(true)}}>
        {(mode==='invite'||mode==='edit') && <label>Display name<input required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>}
        {mode==='invite' && <><label>Fictional email<input type="email" required maxLength={254} placeholder="name@example.com" aria-describedby="am-email-help" aria-invalid={!!email && !fictionalEmail(email.trim())} value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <p id="am-email-help">Use example.com, example.org, example.net or a .test address. No email or credentials will be created.</p></>}
        {(mode==='invite'||mode==='role') && <label>Role template<select value={template} onChange={e=>setTemplate(e.target.value as AdminTemplate)}>
          {roleTemplates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
        {mode==='role' && <p>Current template · {current && templateLabel(current.template)}. Templates are simulated and grant no access.</p>}
        {mode==='status' && current && <><p>Current status <AdministratorBadge status={current.status}/></p>
          <label>Proposed status<select value={status} onChange={e=>setStatus(e.target.value as AdministratorStatus)}>
            {administratorStatuses.filter(s=>statusAllowed(current.status,s)).map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}</select></label>
          <p>Only demo metadata changes. Existing logins, client funds and trading remain unchanged.</p></>}
        {(mode==='status'||mode==='role'||mode==='invite') && <label>{mode==='invite'?'Reason (optional)':'Required reason'}
          <textarea required={mode!=='invite'} minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
        {mode==='resend' && <p>Record a simulated resend. No email will be delivered.</p>}
        <div className="sc-actions"><button type="button" onClick={close}>Cancel</button>
          <button className="portal-primary" disabled={!valid}>Review {mode==='invite'?'invitation':'change'}</button></div>
      </form>}
    {error && <div role="alert"><p>{error}</p>{error.includes('changed') && <button onClick={()=>{resource.retry();choose('menu')}}>Refresh and review</button>}</div>}
  </Modal>
}

export function AdministratorAction({service,session,record,revision,invite=false,detail=false}: {
  service:AdministratorService;session:PortalSession;record?:Administrator;revision:number;invite?:boolean;detail?:boolean
}) {
  const [open,setOpen]=useState(false)
  const trigger=useRef<HTMLButtonElement>(null)
  const close=()=>{setOpen(false);window.requestAnimationFrame(()=>trigger.current?.focus())}
  if(!hasPermission(session,invite?'admins:invite':'admins:view')) return null
  return <><button ref={trigger} className={invite||detail?'portal-primary':'sc-manage-trigger'} type="button"
    aria-label={invite?'Create administrator': 'Manage administrator '+record?.name} onClick={()=>setOpen(true)}>
    {invite?<><UserRound size={16}/> Create administrator</>:detail?<><Shield size={16}/> Manage administrator</>:<Ellipsis size={18}/>}</button>
    {open && <AdministratorDialog service={service} session={session} id={record?.id} initial={invite?'invite':'menu'} revision={revision} close={close}/>}</>
}
