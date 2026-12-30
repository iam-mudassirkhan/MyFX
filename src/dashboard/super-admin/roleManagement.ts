import type { Permission, PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { demoProfile } from '../demoProfile'
import { browserMockStorage, withMockLock, type MockStoragePort } from '../mockStorage'
import type { createAdministratorManagement } from './administratorManagement'
import type { SalesTeamService } from './salesTeam'
import { catalog, definition, allowedScopes, validateGrants, compareGrants, scopeAllows,
  type Grant, type StaffCategory, type CatalogCategory } from './roleCatalog'

export const roleStoreKey='foxnance.demo-role-templates.v1'
export const roleEvent='foxnance:role-templates-changed'
export type RoleChange={id:string;reference:string;actor:string;at:string;action:'create'|'duplicate'|'edit'|'status'
  previous:string|null;next:string|null;reason:string;diff:ReturnType<typeof compareGrants>}
export type RoleTemplate={id:string;reference:string;name:string;description:string;category:CatalogCategory
  system:boolean;active:boolean;grants:Grant[];updatedAt:string|null;version:number;history:RoleChange[]}
export type RoleCommand={operationId:string;expectedVersion:number;reason:string} & (
  {action:'edit';name:string;description:string;grants:Grant[]} | {action:'status';active:boolean})
export type NewRole={operationId:string;name:string;description:string;category:StaffCategory;grants:Grant[];reason:string;duplicateOf?:string}
export type RoleQuery={search?:string;status?:''|'active'|'inactive';kind?:''|'system'|'custom';sort?:'name'|'reference'|'updatedAt';direction?:'asc'|'desc';page?:number;size?:number}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const validText=(s:unknown,min:number,max:number):s is string=>typeof s==='string' && s.trim().length>=min && s.trim().length<=max &&
  !Array.from(s).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))
const norm=(s:string)=>s.trim().replace(/\s+/g,' ').toLowerCase()
const grant=(key:Grant['key'],scope:Grant['scope']='platform'):Grant=>({key,scope})
function seed():RoleTemplate[] {
  const base=(id:string,reference:string,name:string,description:string,category:CatalogCategory,grants:Grant[]):RoleTemplate=>
    ({id,reference,name,description,category,grants,system:true,active:true,updatedAt:null,version:0,history:[]})
  return [
    base('super-admin','ROLE-OWNER','Super Admin','Protected platform owner preview.','owner',catalog.map(p=>grant(p.key,p.scopes.includes('platform')?'platform':p.scopes[0]))),
    base('operations','ROLE-OPS','Operations Admin','Existing administrator operations template.','admin',
      [grant('clients:view'),grant('accounts:view'),grant('kyc:view'),grant('transactions:view'),grant('reports:view')]),
    base('support','ROLE-SUPPORT','Support Admin','Existing administrator support template.','admin',
      [grant('clients:view'),grant('kyc:view'),grant('notifications:view','own')]),
    base('sales','ROLE-SALES','Sales & Marketing','Existing sales identity scope preview.','sales',
      [grant('clients:view','assigned'),grant('accounts:view','assigned'),grant('reports:view','assigned'),grant('notifications:view','own')]),
  ]
}
type Store={schema:1;roles:RoleTemplate[]}
function read(storage:()=>MockStoragePort|null):Store {
  let raw:string|null
  try {const port=storage();if(!port) throw Error();raw=port.getItem(roleStoreKey)} catch {throw new Error('Role storage is unavailable.')}
  if(raw===null) return {schema:1,roles:seed()}
  let s:Store
  try {s=JSON.parse(raw) as Store} catch {throw new Error('Role records are invalid.')}
  const originals=seed()
  if(!s || s.schema!==1 || !Array.isArray(s.roles) || s.roles.length<originals.length ||
    s.roles.some(r=>{
      if(!r || typeof r.id!=='string' || typeof r.reference!=='string' || !validText(r.name,2,80) ||
        !validText(r.description,3,300) || typeof r.active!=='boolean' || typeof r.system!=='boolean' ||
        !Array.isArray(r.grants) || !Array.isArray(r.history) || !Number.isSafeInteger(r.version) || r.version!==r.history.length ||
        !(r.updatedAt===null || typeof r.updatedAt==='string' && Number.isFinite(Date.parse(r.updatedAt)))) return true
      const original=originals.find(o=>o.id===r.id)
      if(original) return JSON.stringify(original)!==JSON.stringify(r)
      if(r.system || !['admin','sales'].includes(r.category) || !r.id.startsWith('role-') || !uuid.test(r.id.slice(5)) ||
        !/^ROLE-[A-F0-9]{12}$/.test(r.reference) || validateGrants(r.grants,r.category as StaffCategory)) return true
      const validGrant=(g:Grant)=>!!g && !!definition(g.key) && allowedScopes(definition(g.key)!,r.category as StaffCategory).includes(g.scope)
      return r.history.some(e=>!e || !uuid.test(e.id) || e.reference!==r.reference || typeof e.actor!=='string' ||
        !Number.isFinite(Date.parse(e.at)) || !['create','duplicate','edit','status'].includes(e.action) ||
        !validText(e.reason,3,500) || !(e.previous===null || typeof e.previous==='string') ||
        !(e.next===null || typeof e.next==='string') || !e.diff || !Array.isArray(e.diff.added) ||
        !Array.isArray(e.diff.removed) || !Array.isArray(e.diff.shared) || !Array.isArray(e.diff.scopes) ||
        [...e.diff.added,...e.diff.removed,...e.diff.shared].some(g=>!validGrant(g)) ||
        e.diff.scopes.some(d=>!d || !definition(d.key) || !allowedScopes(definition(d.key)!,r.category as StaffCategory).includes(d.from) ||
          !allowedScopes(definition(d.key)!,r.category as StaffCategory).includes(d.to)))
    }) || originals.some(o=>!s.roles.some(r=>r.id===o.id)) ||
    new Set(s.roles.map(r=>r.id)).size!==s.roles.length || new Set(s.roles.map(r=>r.reference)).size!==s.roles.length ||
    new Set(s.roles.map(r=>norm(r.name))).size!==s.roles.length ||
    new Set(s.roles.flatMap(r=>r.history.map(e=>e.id))).size!==s.roles.reduce((n,r)=>n+r.history.length,0))
    throw new Error('Role records are invalid.')
  return s
}
export function createRoleManagement(session:PortalSession,admins:ReturnType<typeof createAdministratorManagement>,
  sales:SalesTeamService,storage:()=>MockStoragePort|null=browserMockStorage,
  notify=()=>{if(typeof window!=='undefined') window.dispatchEvent(new Event(roleEvent))}) {
  function auth(p:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,p) || session.user.id!==demoProfile('SUPER_ADMIN').id) throw new Error('Role management access required.')
  }
  function find(s:Store,id:string) {const r=s.roles.find(x=>x.id===id);if(!r) throw new Error('Role unavailable.');return r}
  function operation(s:Store,id:string) {
    if(typeof id!=='string' || !uuid.test(id)) throw new Error('Invalid operation reference.')
    if(s.roles.some(r=>r.history.some(e=>e.id===id))) throw new Error('Operation already submitted.')
  }
  function save(s:Store) {
    try {const port=storage();if(!port) throw Error();port.setItem(roleStoreKey,JSON.stringify(s))}
    catch {throw new Error('Role changes could not be saved.')}
    notify()
  }
  function append(r:RoleTemplate,id:string,action:RoleChange['action'],previous:string|null,next:string|null,reason:string,
    before:Grant[],after:Grant[]) {
    r.history.unshift({id,reference:r.reference,actor:session.user.id,at:new Date().toISOString(),action,previous,next,
      reason:reason.trim(),diff:compareGrants(before,after)})
    r.version++;r.updatedAt=r.history[0].at
  }
  function validate(s:Store,name:string,description:string,category:StaffCategory,grants:Grant[],reason:string,except?:string) {
    if(!validText(name,2,80) || !validText(description,3,300) || !validText(reason,3,500)) throw new Error('Enter a valid name, description and reason.')
    if(s.roles.some(r=>r.id!==except && norm(r.name)===norm(name))) throw new Error('A role with this name already exists.')
    const error=validateGrants(grants,category)
    if(error) throw new Error(error)
  }
  async function staff(signal:AbortSignal) {
    const rows:{id:string;name:string;reference:string;roleId:string;category:CatalogCategory;active:boolean;source:string;status:string}[]=[]
    let page=1,pages:number
    do {const result=await admins.list({page,size:50},signal)
      for(const a of result.items) rows.push({id:a.id,name:a.name,reference:a.reference,roleId:a.template,
        category:a.protected?'owner':'admin',active:a.status==='active',source:a.source,status:a.status})
      pages=result.pages;page++
    } while(page<=pages)
    page=1
    do {const result=await sales.list({page,size:50},signal)
      for(const r of result.items) rows.push({id:r.id,name:r.name,reference:r.reference,roleId:'sales',
        category:'sales',active:r.status==='active',source:r.source,status:r.status})
      pages=result.pages;page++
    } while(page<=pages)
    return rows
  }
  return {
    async list(q:RoleQuery,signal:AbortSignal) {
      auth('roles:view',signal)
      const all=read(storage).roles,people=await staff(signal)
      const enriched=all.map(r=>({id:r.id,reference:r.reference,name:r.name,description:r.description,category:r.category,
        system:r.system,active:r.active,grants:r.grants,updatedAt:r.updatedAt,version:r.version,assigned:people.filter(p=>p.roleId===r.id).length}))
      const term=(q.search ?? '').trim().toLowerCase()
      const rows=enriched.filter(r=>(!term || [r.name,r.reference].some(v=>v.toLowerCase().includes(term))) &&
        (!q.status || r.active===(q.status==='active')) && (!q.kind || r.system===(q.kind==='system')))
      const sort=q.sort ?? 'reference',dir=q.direction==='desc'?-1:1
      rows.sort((a,b)=>{
        if(sort==='updatedAt' && a.updatedAt===null && b.updatedAt!==null) return 1
        if(sort==='updatedAt' && b.updatedAt===null && a.updatedAt!==null) return -1
        return dir*(a[sort] ?? '').localeCompare(b[sort] ?? '') || a.reference.localeCompare(b.reference)
      })
      const size=[10,25,50].includes(q.size ?? 10)?q.size ?? 10:10
      const pages=Math.max(1,Math.ceil(rows.length/size)),page=Math.min(pages,Math.max(1,Math.floor(q.page || 1)))
      return {items:rows.slice((page-1)*size,page*size),total:rows.length,page,pages,
        summary:{total:all.length,active:all.filter(r=>r.active).length,custom:all.filter(r=>!r.system).length,
          assigned:new Set(people.map(p=>p.id)).size}}
    },
    async get(id:string,signal:AbortSignal) {
      auth('roles:view',signal)
      const r=read(storage).roles.find(x=>x.id===id)
      if(!r) return null
      const people=await staff(signal)
      const {history,...profile}=r
      void history
      return {...profile,staff:people.filter(p=>p.roleId===id)}
    },
    async effectivePreview(id:string,signal:AbortSignal) {
      auth('roles:view',signal)
      const r=find(read(storage),id)
      return {name:r.name,active:r.active,grants:r.active?r.grants.filter(g=>definition(g.key)?.configurable):[],
        restricted:r.grants.filter(g=>!definition(g.key)?.configurable),previewOnly:true as const}
    },
    async evaluatePreview(id:string,key:string,actorId:string,resource:{ownerId?:string;assignedStaffIds?:readonly string[]},signal:AbortSignal) {
      auth('roles:view',signal)
      const r=find(read(storage),id),p=definition(key),g=r.grants.find(x=>x.key===key)
      const person=(await staff(signal)).find(x=>x.id===actorId && x.active && x.category===r.category)
      return {allowed:!!(r.active && p?.configurable && g && person && scopeAllows(g.scope,resource,actorId)),previewOnly:true as const}
    },
    async compare(a:string,b:string,signal:AbortSignal) {
      auth('roles:view',signal)
      const s=read(storage),left=find(s,a),right=find(s,b)
      return {left:left.name,right:right.name,...compareGrants(left.grants,right.grants),
        restricted:catalog.filter(p=>!p.configurable && (left.grants.some(g=>g.key===p.key) || right.grants.some(g=>g.key===p.key)))}
    },
    async assignmentPreview(roleId:string,staffId:string,signal:AbortSignal) {
      auth('roles:assign',signal)
      const s=read(storage),role=find(s,roleId),people=await staff(signal),person=people.find(p=>p.id===staffId)
      if(!person || !person.active || person.category==='owner' || role.category==='owner' || !role.active || person.category!==role.category)
        throw new Error('Staff identity or template is ineligible.')
      return {person,role:{id:role.id,name:role.name,reference:role.reference},previous:person.roleId,
        grants:role.grants,previewOnly:true as const}
    },
    async history(id:string,signal:AbortSignal) {auth('roles:history:view',signal);return find(read(storage),id).history},
    async create(input:NewRole,signal:AbortSignal) {
      auth('roles:create',signal)
      return withMockLock(roleStoreKey,()=>{
        signal.throwIfAborted()
        const s=read(storage);operation(s,input.operationId)
        if(input.duplicateOf) {
          const origin=find(s,input.duplicateOf)
          if(origin.category==='owner' || !origin.active || origin.category!==input.category) throw new Error('This template cannot be duplicated.')
          // The submitted grants are validated independently and never inherit privileged actions.
        }
        validate(s,input.name,input.description,input.category,input.grants,input.reason)
        const id=crypto.randomUUID(),reference='ROLE-'+id.replaceAll('-','').slice(0,12).toUpperCase()
        if(s.roles.some(r=>r.reference===reference || r.id==='role-'+id)) throw new Error('Role reference collision. Retry.')
        const r:RoleTemplate={id:'role-'+id,reference,name:input.name.trim(),description:input.description.trim(),
          category:input.category,system:false,active:true,grants:input.grants,updatedAt:null,version:0,history:[]}
        append(r,input.operationId,input.duplicateOf?'duplicate':'create',input.duplicateOf ?? null,reference,input.reason,[],r.grants)
        s.roles.push(r);save(s);return r.id
      })
    },
    async commit(id:string,command:RoleCommand,signal:AbortSignal) {
      auth(command.action==='status'?'roles:manage-status':'roles:edit',signal)
      return withMockLock(roleStoreKey,async()=>{
        signal.throwIfAborted()
        const s=read(storage);operation(s,command.operationId)
        const r=find(s,id)
        if(r.system) throw new Error('System roles are protected.')
        if(r.version!==command.expectedVersion) throw new Error('Role changed in another session. Refresh and review.')
        if(!validText(command.reason,3,500)) throw new Error('A reason of 3 to 500 characters is required.')
        if(command.action==='edit') {
          validate(s,command.name,command.description,r.category as StaffCategory,command.grants,command.reason,id)
          const diff=compareGrants(r.grants,command.grants)
          if(r.name===command.name.trim() && r.description===command.description.trim() && !diff.added.length &&
            !diff.removed.length && !diff.scopes.length) throw new Error('No changes to save.')
          const before=r.grants,previous=r.name+' · '+r.description
          r.name=command.name.trim();r.description=command.description.trim();r.grants=command.grants
          append(r,command.operationId,'edit',previous,r.name+' · '+r.description,command.reason,before,r.grants)
        } else if(command.action==='status') {
          if(typeof command.active!=='boolean' || command.active===r.active) throw new Error('Invalid status change.')
          if(!command.active && (await staff(signal)).some(p=>p.roleId===r.id && p.active)) throw new Error('Reassign active staff before deactivating this template.')
          // Custom templates have preview-only assignments and cannot be stored on staff identities.
          const previous=r.active?'active':'inactive';r.active=command.active
          append(r,command.operationId,'status',previous,r.active?'active':'inactive',command.reason,[],[])
        } else throw new Error('Unknown action.')
        save(s);return r.id
      })
    },
    async sessionGrants(signal:AbortSignal) {auth('roles:view',signal);return [...session.permissions]},
    async staffChoices(signal:AbortSignal) {auth('roles:assign',signal);return (await staff(signal)).filter(p=>p.active && p.category!=='owner')},
  }
}
export type RoleManagement=ReturnType<typeof createRoleManagement>
