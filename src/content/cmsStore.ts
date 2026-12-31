import { browserMockStorage, readMockRecord, withMockLock, writeMockRecord, type MockStoragePort } from '../dashboard/mockStorage'
import { baseline, contentIds, isContentId, validateFields, type ContentFields, type ContentId } from './cmsCatalog'
import type { Permission, PortalSession } from '../dashboard/domain'
import { hasPermission } from '../dashboard/permissions'
import { demoProfile } from '../dashboard/demoProfile'

export const cmsKey='foxnance.demo-cms.v1'
export const cmsEvent='foxnance:cms-changed'
export type DraftState='draft'|'review'|'approved'|'rejected'|'scheduled'
export type Version={id:string;fields:ContentFields;at:string|null;actor:string|null}
export type Draft=Version & {state:DraftState;reviewer:string|null;scheduledAt:string|null;publisher:string|null}
export type ContentEvent={id:string;page:ContentId;version:string;actor:string;at:string;action:string;reason:string|null}
export type PageRecord={revision:number;published:Version[];draft:Draft|null;events:ContentEvent[]}
type Store={schema:1;pages:Partial<Record<ContentId,PageRecord>>}
export type CmsCommand={page:ContentId;expectedRevision:number;operationId:string;action:
  'create'|'save'|'discard'|'request'|'approve'|'reject'|'publish'|'schedule'|'cancel'|'restore';
  fields?:ContentFields;reason?:string;scheduledAt?:string;version?:string;confirmed?:boolean}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const actorId='demo-super_admin'
const validTime=(s:unknown):s is string=>typeof s==='string' && Number.isFinite(Date.parse(s)) && new Date(s).toISOString()===s
export function initialPage(id:ContentId):PageRecord {
  return {revision:0,published:[{id:'baseline-'+id,fields:baseline(id),at:null,actor:null}],draft:null,events:[]}
}
function validateStore(s:Store):Store {
  if(!s || s.schema!==1 || !s.pages || typeof s.pages!=='object' || Array.isArray(s.pages) ||
    Object.keys(s.pages).some(k=>!isContentId(k))) throw Error('CMS storage is invalid.')
  for(const id of contentIds) {
    const p=s.pages[id]
    if(!p) continue
    const versionValid=(v:Version,base=false)=>{
      if(!v || !(base?v.id==='baseline-'+id:typeof v.id==='string' && v.id.startsWith('v-') && uuid.test(v.id.slice(2))) ||
        (base?(v.at!==null || v.actor!==null):(!validTime(v.at) || v.actor!==actorId))) throw Error('CMS version is invalid.')
      validateFields(id,v.fields)
      if(base && JSON.stringify(v.fields)!==JSON.stringify(baseline(id))) throw Error('CMS baseline is invalid.')
    }
    if(!Number.isSafeInteger(p.revision) || p.revision<0 || !Array.isArray(p.published) || !p.published.length ||
      !Array.isArray(p.events) || p.events.length!==p.revision) throw Error('CMS page is invalid.')
    p.published.forEach((v,i)=>versionValid(v,i===0))
    if(new Set(p.published.map(v=>v.id)).size!==p.published.length) throw Error('CMS version is duplicated.')
    if(p.draft) {
      versionValid(p.draft)
      if(!['draft','review','approved','rejected','scheduled'].includes(p.draft.state) ||
        (['approved','scheduled'].includes(p.draft.state)?p.draft.reviewer!==actorId:p.draft.reviewer!==null) ||
        (p.draft.state==='scheduled'?(!validTime(p.draft.scheduledAt) || p.draft.publisher!==actorId):
          (p.draft.scheduledAt!==null || p.draft.publisher!==null))) throw Error('CMS draft is invalid.')
    }
    if(new Set(p.events.map(e=>e.id)).size!==p.events.length || p.events.some(e=>!e || !uuid.test(e.id) ||
      e.page!==id || e.actor!==actorId || !validTime(e.at) || typeof e.version!=='string' ||
      !['create','save','discard','request','approve','reject','publish','schedule','cancel','restore','scheduled-publish'].includes(e.action) ||
      !(e.reason===null || typeof e.reason==='string' && e.reason.length<=300))) throw Error('CMS history is invalid.')
  }
  return s
}
export function readCms(storage:()=>MockStoragePort|null=browserMockStorage):Store {
  const {raw}=readMockRecord(storage,cmsKey)
  return raw?validateStore(JSON.parse(raw) as Store):{schema:1,pages:{}}
}
export function readCmsPage(id:ContentId,storage:()=>MockStoragePort|null=browserMockStorage) {
  if(!isContentId(id)) throw Error('Content page unavailable.')
  return readCms(storage).pages[id]??initialPage(id)
}
function notify() {if(typeof window!=='undefined') window.dispatchEvent(new Event(cmsEvent))}
export function resolvedFields(id:ContentId,raw:string|null):ContentFields {
  try {
    const p=raw?validateStore(JSON.parse(raw) as Store).pages[id]:undefined
    return {...(p?.published.at(-1)?.fields??baseline(id))}
  } catch {return baseline(id)}
}
// A schedule is evaluated when the demo app opens or while a tab is active.
export async function settleCmsSchedules(storage:()=>MockStoragePort|null=browserMockStorage,now=()=>new Date()) {
  return withMockLock(cmsKey,()=>{
    const store=readCms(storage),at=now().toISOString()
    let changed=false
    for(const id of contentIds) {
      const p=store.pages[id],d=p?.draft
      if(!p || !d || d.state!=='scheduled' || !d.scheduledAt || d.scheduledAt>at || d.reviewer!==actorId || d.publisher!==actorId) continue
      p.published.push({id:d.id,fields:{...d.fields},at,actor:actorId})
      p.draft=null;p.revision++
      p.events.push({id:crypto.randomUUID(),page:id,version:d.id,actor:actorId,at,action:'scheduled-publish',reason:null})
      changed=true
    }
    if(changed) {writeMockRecord(readMockRecord(storage,cmsKey).port,cmsKey,store);notify()}
  })
}
export function cmsAuthorize(session:PortalSession,permission:Permission,signal?:AbortSignal) {
  signal?.throwIfAborted()
  if(session.kind!=='demo' || session.user.id!==demoProfile('SUPER_ADMIN').id || !hasPermission(session,permission))
    throw Error('CMS access required.')
}
export function updateCms(cmd:CmsCommand,session:PortalSession,storage:()=>MockStoragePort|null=browserMockStorage,now=()=>new Date()) {
  const permission:Permission=cmd.action==='approve'||cmd.action==='reject'?'cms:review':
    ['publish','schedule','cancel'].includes(cmd.action)?'cms:publish':'cms:edit'
  cmsAuthorize(session,permission)
  const actor=session.user.id
  return withMockLock(cmsKey,()=>{
    if(actor!==actorId || !isContentId(cmd.page) || !uuid.test(cmd.operationId)) throw Error('Invalid CMS operation.')
    const store=readCms(storage),p=store.pages[cmd.page]??initialPage(cmd.page),at=now().toISOString()
    if(contentIds.some(id=>store.pages[id]?.events.some(e=>e.id===cmd.operationId))) throw Error('This operation was already submitted.')
    if(cmd.expectedRevision!==p.revision) throw Error('Content changed in another tab. Reload before continuing.')
    const d=p.draft
    let version=d?.id??p.published.at(-1)!.id,reason:string|null=null
    const makeDraft=(fields:ContentFields):Draft=>({id:'v-'+cmd.operationId,fields:validateFields(cmd.page,fields),
      at,actor,state:'draft',reviewer:null,scheduledAt:null,publisher:null})
    switch(cmd.action) {
      case 'create':
        if(d) throw Error('A draft already exists.')
        p.draft=makeDraft(p.published.at(-1)!.fields);version=p.draft.id;break
      case 'save':
        if(!d || !cmd.fields) throw Error('Draft unavailable.')
        p.draft=makeDraft(cmd.fields);version=p.draft.id;break
      case 'discard':
        if(!d || !cmd.confirmed) throw Error('Confirm draft removal.')
        p.draft=null;break
      case 'request':
        if(!d || !['draft','rejected'].includes(d.state)) throw Error('Draft cannot be submitted.')
        validateFields(cmd.page,d.fields);d.state='review';d.reviewer=null;break
      case 'approve':
      case 'reject':
        if(!d || d.state!=='review') throw Error('Review is no longer available.')
        if(cmd.action==='reject') {
          reason=cmd.reason?.trim()??''
          if(reason.length<8 || reason.length>300) throw Error('Enter a rejection reason of 8–300 characters.')
          d.state='rejected';d.reviewer=null
        } else {d.state='approved';d.reviewer=actor}
        break
      case 'publish':
        if(!d || d.state!=='approved' || d.reviewer!==actor || !cmd.confirmed) throw Error('Approved draft and confirmation required.')
        validateFields(cmd.page,d.fields)
        p.published.push({id:d.id,fields:{...d.fields},at,actor});p.draft=null;break
      case 'schedule':
        if(!d || d.state!=='approved' || d.reviewer!==actor || !cmd.confirmed || !validTime(cmd.scheduledAt) ||
          cmd.scheduledAt<=at) throw Error('Choose a future UTC time for an approved draft.')
        d.state='scheduled';d.scheduledAt=cmd.scheduledAt;d.publisher=actor;break
      case 'cancel':
        if(!d || d.state!=='scheduled' || !cmd.confirmed) throw Error('Schedule unavailable.')
        d.state='approved';d.scheduledAt=null;d.publisher=null;break
      case 'restore': {
        const v=p.published.find(v=>v.id===cmd.version)
        if(!v || d || !cmd.confirmed) throw Error('Discard the current draft before restoring a version.')
        p.draft=makeDraft(v.fields);version=p.draft.id;break
      }
      default: throw Error('Unsupported CMS operation.')
    }
    p.revision++
    p.events.push({id:cmd.operationId,page:cmd.page,version,actor,at,action:cmd.action,reason})
    store.pages[cmd.page]=p
    writeMockRecord(readMockRecord(storage,cmsKey).port,cmsKey,store);notify()
    return structuredClone(p)
  })
}
