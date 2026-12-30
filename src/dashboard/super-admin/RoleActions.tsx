import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy, Pencil, Plus, Shield, UsersRound, GitCompareArrows, Power } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import type { PortalSession, Permission } from '../domain'
import { hasPermission } from '../permissions'
import { validateGrants, type Grant, type StaffCategory } from './roleCatalog'
import type { RoleManagement } from './roleManagement'
import { RoleMatrix } from './RoleMatrix'
import { PermissionDiff, type RoleProfile } from './RoleDiff'
import { useUnsavedRole } from './useUnsavedRole'
import './roles.css'

type EditorMode='create'|'duplicate'|'edit'|'status'
type ToolMode='compare'|'assign'
const titles:Record<EditorMode|ToolMode,string>={create:'Create role template',duplicate:'Duplicate role template',
  edit:'Edit role permissions',status:'Change template status',compare:'Compare role templates',assign:'Staff assignment preview'}
const can=(session:PortalSession,p:Permission)=>hasPermission(session,p)
function RoleEditor({service,mode,role,close}:{service:RoleManagement;mode:EditorMode;role?:RoleProfile;close:()=>void}) {
  const [name,setName]=useState(mode==='duplicate'?(role?.name ?? '')+' copy':mode==='edit'?role?.name ?? '':'')
  const [description,setDescription]=useState(role?.description ?? '')
  const [category,setCategory]=useState<StaffCategory>(role?.category==='sales'?'sales':'admin')
  const [grants,setGrants]=useState<Grant[]>(role?.grants ?? [])
  const [reason,setReason]=useState(''),[review,setReview]=useState(false),[saved,setSaved]=useState(false)
  const [error,setError]=useState(''),[busy,setBusy]=useState(false)
  const op=useRef(crypto.randomUUID()),lock=useRef(false)
  const [initial]=useState(()=>JSON.stringify([name,description,category,grants]))
  const dirty=!saved && (JSON.stringify([name,description,category,grants])!==initial || !!reason.trim())
  useUnsavedRole(dirty)
  const validation=mode==='status'?null:validateGrants(grants,category)
  const valid=(mode==='status' || (name.trim().length>=2 && name.trim().length<=80 && description.trim().length>=3 &&
    description.trim().length<=300 && !validation)) && reason.trim().length>=3 && reason.trim().length<=500
  function dismiss() {
    if(busy) return
    if(dirty && !window.confirm('Discard unsaved role changes?')) return
    close()
  }
  useEffect(()=>{document.getElementById('dialog-heading')?.focus()},[review,saved])
  async function submit() {
    if(!valid || lock.current) return
    lock.current=true;setBusy(true);setError('')
    try {
      const signal=new AbortController().signal
      if(mode==='create' || mode==='duplicate') await service.create({operationId:op.current,name,description,category,grants,reason,
        ...(mode==='duplicate' && role?{duplicateOf:role.id}:{})},signal)
      else {
        if(!role) throw new Error('Role unavailable.')
        const base={operationId:op.current,expectedVersion:role.version,reason}
        if(mode==='status') await service.commit(role.id,{...base,action:'status',active:!role.active},signal)
        else await service.commit(role.id,{...base,action:'edit',name,description,grants},signal)
      }
      setSaved(true)
    } catch(e) {setError(e instanceof Error?e.message:'Unable to save role.')}
    finally {lock.current=false;setBusy(false)}
  }
  return <Modal className="role-editor sc-management-dialog" onClose={dismiss}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{saved?'Role changes saved':review?'Review role changes':titles[mode]}</h2>
    {saved?<div role="status"><p>Saved to the local policy preview. Session permissions remain unchanged.</p><button className="portal-primary" onClick={close}>Done</button></div>:
      review?<div className="role-review">
        <h3>{mode==='status'?role?.name:name}</h3>
        {mode==='status'?<p>{role?.active?'Active → Inactive':'Inactive → Active'}</p>:<>
          <p>{description}</p><PermissionDiff before={mode==='edit'?role?.grants ?? []:[]} after={grants}/></>}
        <p>Reason · {reason}</p><p>These changes affect the simulated policy preview only.</p>
        <div className="sc-actions"><button disabled={busy} onClick={()=>setReview(false)}>Back</button>
          <button className="portal-primary" disabled={busy} onClick={()=>void submit()}>{busy?'Saving…':'Confirm save'}</button></div>
      </div>:<form className="sc-management-form" onSubmit={e=>{e.preventDefault();if(valid) setReview(true)}}>
        <p className="sc-note">Preview configuration only. No login privileges are changed.</p>
        {mode==='status'?<p>{role?.name} · {role?.active?'Deactivate':'Activate'} this custom template.</p>:<>
          <label>Role name<input required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
          <label>Description<textarea required minLength={3} maxLength={300} value={description} onChange={e=>setDescription(e.target.value)}/></label>
          <label>Staff category<select value={category} disabled={mode==='edit'||mode==='duplicate'} onChange={e=>{
            setCategory(e.target.value as StaffCategory);setGrants([])
          }}><option value="admin">Admin</option><option value="sales">Sales</option></select></label>
          <h3>Permission matrix</h3><RoleMatrix grants={grants} category={category} editable onChange={setGrants}/>
          {dirty && <div className="role-dirty" role="status">Unsaved changes <button type="button" onClick={()=>{
            const [n,d,c,g]=JSON.parse(initial) as [string,string,StaffCategory,Grant[]]
            setName(n);setDescription(d);setCategory(c);setGrants(g);setReason('')
          }}>Reset draft</button></div>}
          {validation && <p role="alert">{validation}</p>}
        </>}
        <label>Required reason<textarea required minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <div className="sc-actions"><button type="button" onClick={dismiss}>Cancel</button>
          <button className="portal-primary" disabled={!valid}>Review changes</button></div>
      </form>}
    {error && <p role="alert">{error} {error.includes('changed') && 'Close and reopen the role to review the latest version.'}</p>}
  </Modal>
}
function RoleTool({service,mode,role,close}:{service:RoleManagement;mode:ToolMode;role?:RoleProfile;close:()=>void}) {
  const [left,setLeft]=useState(role?.id ?? ''),[right,setRight]=useState(''),[staff,setStaff]=useState('')
  const [preview,setPreview]=useState<{person:string;previous:string;next:string}|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const load=useCallback(async(signal:AbortSignal)=>{
    const result=await service.list({size:50},signal)
    const roles=[...result.items]
    for(let page=2;page<=result.pages;page++) roles.push(...(await service.list({size:50,page},signal)).items)
    return {roles,staff:mode==='assign'?await service.staffChoices(signal):[]}
  },[service,mode])
  const data=usePortalResource(load)
  const selectedCategory=data.state.status==='success'?data.state.data.roles.find(r=>r.id===left)?.category:undefined
  const compareLoad=useCallback((signal:AbortSignal)=>mode==='compare' && left && right?service.compare(left,right,signal):Promise.resolve(null),
    [service,mode,left,right])
  const comparison=usePortalResource(compareLoad)
  async function check() {
    if(busy) return
    setBusy(true);setError('')
    try {
      const result=await service.assignmentPreview(left,staff,new AbortController().signal)
      setPreview({person:result.person.name,previous:result.previous,next:result.role.name})
    } catch(e) {setError(e instanceof Error?e.message:'Preview unavailable.')}
    finally {setBusy(false)}
  }
  return <Modal className="role-tool sc-management-dialog" onClose={close}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{titles[mode]}</h2>
    <p>Read-only preview. No staff login or session permissions are changed.</p>
    {data.state.status!=='success'?<ResourceStatus status={data.state.status} retry={data.retry}/>:<>
      <label>{mode==='compare'?'First role':'Proposed role'}<select value={left} onChange={e=>{setLeft(e.target.value);setStaff('');setPreview(null);setError('')}}>
        <option value="">Select role</option>{data.state.data.roles.filter(r=>mode==='compare'||r.active && r.category!=='owner').map(r=>
          <option key={r.id} value={r.id}>{r.name} · {r.reference}</option>)}</select></label>
      {mode==='compare'?<>
        <label>Second role<select value={right} onChange={e=>setRight(e.target.value)}><option value="">Select role</option>
          {data.state.data.roles.map(r=><option key={r.id} value={r.id}>{r.name} · {r.reference}</option>)}</select></label>
        {left && right && (comparison.state.status!=='success'?<ResourceStatus status={comparison.state.status} retry={comparison.retry}/>:
          comparison.state.data && <><h3>Shared permissions</h3><p>{comparison.state.data.shared.map(g=>g.key+' · '+g.scope).join(', ') || 'None'}</p>
            <PermissionDiff before={data.state.data.roles.find(r=>r.id===left)?.grants ?? []} after={data.state.data.roles.find(r=>r.id===right)?.grants ?? []}/>
            <h3>Restricted actions</h3><p>{comparison.state.data.restricted.map(p=>p.key).join(', ') || 'None'}</p></>)}
      </>:<>
        <label>Staff identity<select value={staff} onChange={e=>{setStaff(e.target.value);setPreview(null);setError('')}}><option value="">Select staff</option>
          {data.state.data.staff.filter(p=>!left || p.category===selectedCategory).map(p=><option key={p.id} value={p.id}>{p.name} · {p.category}</option>)}</select></label>
        <button className="portal-primary" disabled={!left || !staff || busy} onClick={()=>void check()}>{busy?'Checking…':'Preview assignment'}</button>
        {preview && <div role="status"><p>{preview.person} · {preview.previous} → {preview.next}</p>
          <p>Preview only. Custom templates cannot be assigned to existing staff records in this phase.</p></div>}
      </>}
    </>}
    {error && <p role="alert">{error}</p>}
  </Modal>
}
export function RoleActions({service,session,role}:{service:RoleManagement;session:PortalSession;role?:RoleProfile}) {
  const [mode,setMode]=useState<EditorMode|ToolMode|null>(null)
  const [snapshot,setSnapshot]=useState<RoleProfile|undefined>(undefined)
  const trigger=useRef<HTMLElement|null>(null)
  function open(next:EditorMode|ToolMode,e:React.MouseEvent<HTMLButtonElement>) {trigger.current=e.currentTarget;setSnapshot(role);setMode(next)}
  function close() {setMode(null);requestAnimationFrame(()=>trigger.current?.focus())}
  return <div className="role-actions">
    {!role && can(session,'roles:create') && <button className="portal-primary" onClick={e=>open('create',e)}><Plus size={16}/> Create role</button>}
    {!role && <button onClick={e=>open('compare',e)}><GitCompareArrows size={16}/> Compare roles</button>}
    {role && !role.system && can(session,'roles:edit') && <button onClick={e=>open('edit',e)}><Pencil size={16}/> Edit permissions</button>}
    {role && !role.system && can(session,'roles:manage-status') && <button onClick={e=>open('status',e)}><Power size={16}/> {role.active?'Deactivate':'Activate'}</button>}
    {role && role.active && role.category!=='owner' && can(session,'roles:create') && <button onClick={e=>open('duplicate',e)}><Copy size={16}/> Duplicate</button>}
    {role && role.category!=='owner' && role.active && can(session,'roles:assign') && <button onClick={e=>open('assign',e)}><UsersRound size={16}/> Assignment preview</button>}
    {role && <button onClick={e=>open('compare',e)}><Shield size={16}/> Compare</button>}
    {mode && (mode==='compare'||mode==='assign'?<RoleTool service={service} mode={mode} role={snapshot} close={close}/>:
      <RoleEditor service={service} mode={mode} role={snapshot} close={close}/>)}
  </div>
}
