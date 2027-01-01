import type { Permission, PortalSession } from '../domain'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import { browserMockStorage, readMockRecord, withMockLock, writeMockRecord, type MockStoragePort } from '../mockStorage'
import { auditLabels, type ActivityAuditService, type AuditModule } from './activityAudit'
import type { ApprovalCenter, ApprovalKind } from './approvalCenter'

export const platformNoticeKey='foxnance.demo-platform-notifications.v1.'
export const platformNoticeEvent='foxnance:platform-notification-changed'
export const platformNoticePath=(id:string)=>'/super-admin/notifications/'+encodeURIComponent(id)
export const noticeCategories=['approvals','verification','funds','accounts','clients','staff','partners','promotions','cms','settings','reports'] as const
export type PlatformCategory=typeof noticeCategories[number]
export type PlatformNotice={id:string;title:string;message:string;category:PlatformCategory;priority:'important'|'general';
  at:string;read:boolean;module:string;target:string;sourceEvent:string|null;href:string|null;actionable:boolean}
export type PlatformNoticeQuery={search?:string;category?:PlatformCategory|'';priority?:''|'important'|'general';
  read?:''|'read'|'unread';from?:string;to?:string;sort?:'newest'|'oldest';page?:number;size?:number}
type ReadStore={schema:1;owner:string;version:number;readIds:string[];operations:string[]}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const safeId=(s:unknown):s is string=>typeof s==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_~.:-]{0,399}$/.test(s)
const categories:Record<AuditModule,PlatformCategory>={clients:'clients',administrators:'staff',sales:'staff',roles:'staff',
  approvals:'approvals',trading:'accounts',partners:'partners',promotions:'promotions',reports:'reports',cms:'cms',settings:'settings'}
const sourceRoutes:Record<AuditModule,{base:string;permission:Permission;detail:boolean}>={
  clients:{base:'/super-admin/users',permission:'clients:view',detail:true},
  administrators:{base:'/super-admin/admins',permission:'admins:view',detail:true},
  sales:{base:'/super-admin/sales',permission:'sales-team:view',detail:true},
  roles:{base:'/super-admin/roles',permission:'roles:view',detail:true},
  approvals:{base:'/super-admin/approvals',permission:'approvals:view',detail:false},
  trading:{base:'/super-admin/trading-accounts',permission:'trading-accounts:view',detail:true},
  partners:{base:'/super-admin/partners',permission:'partners:view',detail:true},
  promotions:{base:'/super-admin/promotions',permission:'promotions:view',detail:true},
  reports:{base:'/super-admin/reports',permission:'reports:view',detail:false},
  cms:{base:'/super-admin/cms',permission:'cms:view',detail:true},
  settings:{base:'/super-admin/settings/history',permission:'system-settings:history:view',detail:false},
}
const requestPermission:Record<ApprovalKind,Permission>={kyc:'kyc:view',deposit:'deposits:view',withdrawal:'withdrawals:view',account:'trading-accounts:view'}
const requestTitle:Record<ApprovalKind,string>={kyc:'KYC review requested',deposit:'Deposit review requested',
  withdrawal:'Withdrawal review requested',account:'Live account review requested'}
const displayActions=new Set(['status','note','assign','export','invite','edit','role','resend','assignment','create','duplicate',
  'approved for followup','rejected','information requested','rule update','flag','clear','restriction request','suspension request',
  'restrict','suspend','reactivate','terms version','request review','approve review','publish','pause','resume','cancel',
  'generate','save','reset','discard','request','approve','reject','schedule','restore','scheduled publish'])
function approvalTargetAllowed(session:PortalSession,target:string) {
  const kind=target.split('~')[0] as ApprovalKind
  return Object.hasOwn(requestPermission,kind) && hasPermission(session,requestPermission[kind])
}
export function platformNoticeLink(session:PortalSession,module:AuditModule,target:string,action:string) {
  const route=sourceRoutes[module]
  if(!route || !safeId(target) || !hasPermission(session,route.permission)) return null
  if(module==='approvals' && action==='rule update') return hasPermission(session,'approvals:rules:view')?route.base+'/rules':null
  if(module==='approvals') return approvalTargetAllowed(session,target)?route.base+'/'+encodeURIComponent(target):null
  return route.detail?route.base+'/'+encodeURIComponent(target):route.base
}
export function filterPlatformNotices(items:readonly PlatformNotice[],q:PlatformNoticeQuery) {
  const term=q.search?.trim().toLowerCase()??''
  return items.filter(n=>(!term || [n.title,n.message,n.module,n.target].join(' ').toLowerCase().includes(term)) &&
    (!q.category || n.category===q.category) && (!q.priority || n.priority===q.priority) &&
    (!q.read || n.read===(q.read==='read')) && (!q.from || n.at.slice(0,10)>=q.from) && (!q.to || n.at.slice(0,10)<=q.to))
    .sort((a,b)=>(q.sort==='oldest'?1:-1)*(Date.parse(a.at)-Date.parse(b.at)) || a.id.localeCompare(b.id))
}
export function pagePlatformNotices(items:readonly PlatformNotice[],q:PlatformNoticeQuery) {
  const rows=filterPlatformNotices(items,q),size=[10,25,50].includes(q.size??10)?q.size??10:10
  const pages=Math.max(1,Math.ceil(rows.length/size)),page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
  return {items:rows.slice((page-1)*size,page*size),total:rows.length,page,pages,
    summary:{total:items.length,unread:items.filter(n=>!n.read).length,important:items.filter(n=>n.priority==='important').length,
      period:filterPlatformNotices(items,{from:q.from,to:q.to}).length}}
}
export type ReadCommand={operationId:string;expectedVersion:number} & (
  {action:'read'|'unread';id:string}|{action:'all-read'})
export function createPlatformNotifications(session:PortalSession,audit:Pick<ActivityAuditService,'snapshot'>,
  approvals:Pick<ApprovalCenter,'list'>,storage:()=>MockStoragePort|null=browserMockStorage,
  notify=()=>{if(typeof window!=='undefined') window.dispatchEvent(new Event(platformNoticeEvent))}) {
  const owner=demoProfile('SUPER_ADMIN').id,key=platformNoticeKey+owner
  function auth(p:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(session.kind!=='demo' || session.user.id!==owner || !hasPermission(session,p)) throw Error('Platform notification access required.')
  }
  function read():ReadStore {
    const raw=readMockRecord(storage,key).raw
    if(raw===null) return {schema:1,owner,version:0,readIds:[],operations:[]}
    let s:ReadStore
    try {s=JSON.parse(raw) as ReadStore} catch {throw Error('Notification state is invalid. Existing data has been preserved.')}
    if(!s || s.schema!==1 || s.owner!==owner || !Number.isSafeInteger(s.version) || s.version<0 ||
      !Array.isArray(s.readIds) || s.readIds.some(id=>!safeId(id)) || new Set(s.readIds).size!==s.readIds.length ||
      !Array.isArray(s.operations) || s.operations.length!==s.version || s.operations.some(id=>!uuid.test(id)) ||
      new Set(s.operations).size!==s.operations.length) throw Error('Notification state is invalid. Existing data has been preserved.')
    return s
  }
  async function collect(signal:AbortSignal) {
    auth('notifications:view',signal)
    const rows:PlatformNotice[]=[],unavailable:string[]=[]
    if(hasPermission(session,'approvals:view') && hasPermission(session,'clients:view')) {
      try {
        for(let page=1;;page++) {
          const result=await approvals.list({status:'pending',page,size:50},signal)
          for(const a of result.items) {
            if(!hasPermission(session,requestPermission[a.kind]) || !safeId(a.id) || !Number.isFinite(Date.parse(a.submittedAt))) continue
            rows.push({id:'request~'+a.id,title:requestTitle[a.kind],message:'A source request is awaiting administrative review.',
              category:a.kind==='kyc'?'verification':a.kind==='account'?'accounts':'funds',priority:'important',
              at:a.submittedAt,read:false,module:'Approval Center',target:a.sourceReference,sourceEvent:null,
              href:'/super-admin/approvals/'+encodeURIComponent(a.id),actionable:true})
          }
          if(page>=result.pages) break
        }
      } catch {signal.throwIfAborted();unavailable.push('Approval requests')}
    }
    if(hasPermission(session,'activity:view')) {
      try {
        const snapshot=await audit.snapshot(signal)
        unavailable.push(...snapshot.unavailable.map(m=>auditLabels[m]))
        for(const e of snapshot.events) {
          if(!safeId(e.id) || !hasPermission(session,sourceRoutes[e.module].permission)) continue
          if(e.module==='approvals' && e.action!=='rule update' && !approvalTargetAllowed(session,e.target)) continue
          rows.push({id:'event~'+e.id,title:auditLabels[e.module]+' · '+(displayActions.has(e.action)?e.action:'recorded event'),
            message:'An administrative event was recorded in '+auditLabels[e.module]+'.',
            category:categories[e.module],priority:'general',at:e.at,read:false,module:auditLabels[e.module],
            target:e.target,sourceEvent:safeId(e.sourceId)?e.sourceId:null,
            href:platformNoticeLink(session,e.module,e.target,e.action),actionable:false})
        }
      } catch {signal.throwIfAborted();unavailable.push('Administrative history')}
    }
    auth('notifications:view',signal)
    return {items:[...new Map(rows.map(n=>[n.id,n])).values()].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id)),unavailable}
  }
  async function snapshot(signal:AbortSignal) {
    const data=await collect(signal),s=read(),readIds=new Set(s.readIds)
    return {...data,items:data.items.map(n=>({...n,read:readIds.has(n.id)})),version:s.version}
  }
  return {
    snapshot,
    async list(q:PlatformNoticeQuery,signal:AbortSignal) {return pagePlatformNotices((await snapshot(signal)).items,q)},
    async detail(id:string,signal:AbortSignal) {
      auth('notifications:details:view',signal)
      return safeId(id)?(await snapshot(signal)).items.find(n=>n.id===id)??null:null
    },
    async update(command:ReadCommand,signal:AbortSignal) {
      auth('notifications:manage-read-state',signal)
      const data=await collect(signal)
      auth('notifications:manage-read-state',signal)
      if(!uuid.test(command.operationId) || !['read','unread','all-read'].includes(command.action)) throw Error('Invalid notification operation.')
      if(command.action!=='all-read' && (!safeId(command.id) || !data.items.some(n=>n.id===command.id))) throw Error('Notification unavailable.')
      if(command.action==='all-read' && data.unavailable.length) throw Error('Some sources are unavailable. Retry before marking all.')
      return withMockLock(key,()=>{
        auth('notifications:manage-read-state',signal)
        const s=read()
        if(s.operations.includes(command.operationId)) throw Error('This operation was already submitted.')
        if(s.version!==command.expectedVersion) throw Error('Notifications changed in another tab. Refresh and retry.')
        const ids=new Set(s.readIds)
        if(command.action==='all-read') data.items.forEach(n=>ids.add(n.id))
        else if(command.action==='read') ids.add(command.id)
        else ids.delete(command.id)
        if(ids.size===s.readIds.length && s.readIds.every(id=>ids.has(id))) return s.version
        s.readIds=[...ids].sort();s.version++;s.operations.push(command.operationId)
        writeMockRecord(readMockRecord(storage,key).port,key,s)
        notify()
        return s.version
      })
    },
  }
}
export type PlatformNotificationService=ReturnType<typeof createPlatformNotifications>
export type PlatformNoticeSnapshot=Awaited<ReturnType<PlatformNotificationService['snapshot']>>
