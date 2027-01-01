import type { Permission, PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { demoProfile } from '../demoProfile'
import { roleLabels, type Role } from '../routes'
import { csvRows } from '../reports/export'
import { cmsAuthorize, readCms } from '../../content/cmsStore'
import { contentIds } from '../../content/cmsCatalog'
import { readCampaignCatalog } from '../promotions/catalog'
import type { createClientAdministration } from './clientAdministration'
import type { createClientDirectory } from './clientDirectory'
import type { createAdministratorManagement } from './administratorManagement'
import type { createSalesRoster } from './salesRoster'
import type { createRoleManagement } from './roleManagement'
import type { ApprovalCenter } from './approvalCenter'
import type { createTradingManagement } from './tradingManagement'
import type { createPartnerManagement } from './partnerManagement'
import type { createPlatformReports } from './platformReports'
import type { SystemSettingsService } from './systemSettings'
import { settingsCatalog } from './settingsCatalog'

export const auditModules=['clients','administrators','sales','roles','approvals','trading','partners','promotions','reports','cms','settings'] as const
export type AuditModule=typeof auditModules[number]
export const auditLabels:Record<AuditModule,string>={clients:'Client Management',administrators:'Admin Management',sales:'Sales Team',
  roles:'Roles & Permissions',approvals:'Approval Center',trading:'Trading Accounts',partners:'IB & Partners',
  promotions:'Promotions',reports:'Reports & Analytics',cms:'CMS',settings:'System Settings'}
export type AuditOutcome='recorded'|'approved'|'rejected'|'information_requested'
export type AuditEvent={id:string;sourceId:string;module:AuditModule;at:string;actor:string|null;role:string|null;
  action:string;target:string;outcome:AuditOutcome;summary:string;href:string|null}
export type AuditQuery={search?:string;module?:AuditModule|'';action?:string;actor?:string;outcome?:AuditOutcome|'';
  from?:string;to?:string;direction?:'asc'|'desc';page?:number;size?:number}
type Dependencies={
  directory:ReturnType<typeof createClientDirectory>;clients:ReturnType<typeof createClientAdministration>;
  admins:ReturnType<typeof createAdministratorManagement>;sales:ReturnType<typeof createSalesRoster>;
  roles:ReturnType<typeof createRoleManagement>;approvals:ApprovalCenter;trading:ReturnType<typeof createTradingManagement>;
  partners:ReturnType<typeof createPartnerManagement>;reports:ReturnType<typeof createPlatformReports>;settings:SystemSettingsService
}
type SourceEvent={id:string;at:string;actor?:string|null;action:string}
const safeRef=(v:unknown):v is string=>typeof v==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_~.:-]{0,159}$/.test(v)
const validTime=(v:string)=>Number.isFinite(Date.parse(v))
const roles=Object.keys(roleLabels) as Role[]
function identity(id?:string|null) {
  const role=roles.find(r=>demoProfile(r).id===id)
  return role?{actor:demoProfile(role).name,role:roleLabels[role]}:{actor:null,role:null}
}
// Only controlled action codes and source references enter the projection. Free-text reasons,
// notes, payloads, permission diffs and personal contact fields never leave their source.
export function projectAudit(module:AuditModule,event:SourceEvent,target:string,href:string|null,
  outcome:AuditOutcome='recorded'):AuditEvent|null {
  if(!safeRef(event.id) || !safeRef(target) || !validTime(event.at) || !/^[a-z][a-z_-]{0,39}$/.test(event.action)) return null
  const action=event.action.replaceAll('_',' ').replaceAll('-',' ')
  return {id:module+'~'+target+'~'+event.id,sourceId:event.id,module,at:event.at,...identity(event.actor),action,
    target,outcome,summary:auditLabels[module]+' · '+action,href}
}
export function filterAudit(events:readonly AuditEvent[],q:AuditQuery) {
  const term=q.search?.trim().toLowerCase()??''
  const rows=events.filter(e=>(!term || [e.id,e.actor??'',e.role??'',auditLabels[e.module],e.action,e.target,e.outcome].join(' ').toLowerCase().includes(term)) &&
    (!q.module || e.module===q.module) && (!q.action || e.action===q.action) && (!q.actor || e.actor===q.actor) &&
    (!q.outcome || e.outcome===q.outcome) && (!q.from || e.at.slice(0,10)>=q.from) && (!q.to || e.at.slice(0,10)<=q.to))
  const dir=q.direction==='asc'?1:-1
  return rows.sort((a,b)=>dir*(Date.parse(a.at)-Date.parse(b.at)) || a.id.localeCompare(b.id))
}
export function uniqueAudit(events:readonly AuditEvent[]) {
  const seen=new Set<string>()
  return events.filter(e=>{if(seen.has(e.id)) return false;seen.add(e.id);return true})
}
async function collect<T>(load:(page:number)=>Promise<{items:T[];pages:number}>) {
  const items:T[]=[]
  for(let page=1;;page++) {
    const result=await load(page);items.push(...result.items)
    if(page>=result.pages) break
  }
  return items
}
type AuditSnapshot={events:AuditEvent[];unavailable:AuditModule[];modules:AuditModule[]}
export function pageAudit(data:AuditSnapshot,q:AuditQuery) {
  const matches=filterAudit(data.events,q),size=[10,25,50].includes(q.size??10)?q.size??10:10
  const pages=Math.max(1,Math.ceil(matches.length/size)),page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
  return {items:matches.slice((page-1)*size,page*size),total:matches.length,page,pages,unavailable:data.unavailable,
    modules:data.modules,actions:[...new Set(data.events.map(e=>e.action))].sort(),
    actors:[...new Set(data.events.flatMap(e=>e.actor?[e.actor]:[]))].sort(),
    summary:{total:data.events.length,period:filterAudit(data.events,{from:q.from,to:q.to}).length,
      decisions:data.events.filter(e=>e.module==='approvals' && e.outcome!=='recorded').length}}
}
export function createActivityAudit(session:PortalSession,d:Dependencies) {
  function auth(p:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(session.kind!=='demo' || session.user.id!==demoProfile('SUPER_ADMIN').id || !hasPermission(session,p)) throw Error('Activity access required.')
  }
  const allowed:Record<AuditModule,Permission[]>={clients:['clients:history:view'],administrators:['admins:history:view'],
    sales:['sales-team:history:view'],roles:['roles:history:view'],approvals:['approvals:history:view'],
    trading:['trading-accounts:history:view'],partners:['partners:history:view'],
    promotions:['promotions:history:view'],reports:['reports:history:view'],cms:['cms:history:view'],settings:['system-settings:history:view']}
  const can=(m:AuditModule)=>allowed[m].every(p=>hasPermission(session,p))
  async function load(signal:AbortSignal) {
    auth('activity:view',signal)
    const events:AuditEvent[]=[],unavailable:AuditModule[]=[]
    const add=(m:AuditModule,e:SourceEvent,target:string,base:string,outcome:AuditOutcome='recorded',detail=true,summary?:string)=>{
      const href=detail?base+'/'+encodeURIComponent(target):base
      const row=projectAudit(m,e,target,href,outcome)
      if(row) events.push(summary?{...row,summary}:row)
    }
    const loaders:Record<AuditModule,()=>Promise<void>>={
      clients:async()=>{
        const rows=await collect(page=>d.directory.list({page,size:50},signal))
        for(const r of rows) for(const e of await d.clients.history(r.id,signal)) {
          const statuses=['active','restricted','suspended']
          const summary=e.action==='status' && statuses.includes(e.previous??'') && statuses.includes(e.next??'')?
            'Administrative status · '+e.previous+' → '+e.next:undefined
          add('clients',e,r.id,'/super-admin/users','recorded',true,summary)
        }
      },
      administrators:async()=>{
        const rows=await collect(page=>d.admins.list({page,size:50},signal))
        for(const r of rows) for(const e of await d.admins.history(r.id,signal)) add('administrators',e,r.id,'/super-admin/admins')
      },
      sales:async()=>{
        for(const r of await d.sales.list(signal)) for(const e of r.history) add('sales',e,r.id,'/super-admin/sales')
      },
      roles:async()=>{
        const rows=await collect(page=>d.roles.list({page,size:50},signal))
        for(const r of rows) for(const e of await d.roles.history(r.id,signal)) {
          const summary='Role template · '+e.diff.added.length+' permissions added, '+e.diff.removed.length+
            ' removed, '+e.diff.scopes.length+' scope changes'
          add('roles',e,r.id,'/super-admin/roles','recorded',true,summary)
        }
      },
      approvals:async()=>{
        for(const e of await d.approvals.history(signal)) add('approvals',{...e,action:e.next},e.requestId,'/super-admin/approvals',
          e.next==='approved_for_followup'?'approved':e.next==='rejected'?'rejected':'information_requested')
        if(hasPermission(session,'approvals:rules:view')) {
          const rules=await d.approvals.rules(signal)
          for(const e of rules.history) add('approvals',{...e,action:'rule-update'},e.ruleId,'/super-admin/approvals/rules', 'recorded',false)
        }
      },
      trading:async()=>{
        const rows=await collect(page=>d.trading.listAccounts({page,size:50},signal))
        for(const r of rows) for(const e of await d.trading.getManagementHistory(r.account.id,signal))
          add('trading',e,r.account.id,'/super-admin/trading-accounts')
      },
      partners:async()=>{
        const rows=await collect(page=>d.partners.list({page,size:50},signal))
        for(const r of rows) for(const e of (await d.partners.history(r.id,signal))??[]) add('partners',e,r.id,'/super-admin/partners')
      },
      promotions:async()=>{
        for(const e of readCampaignCatalog().events) add('promotions',e,e.campaignId,'/super-admin/promotions')
      },
      reports:async()=>{
        for(const e of await d.reports.history(signal)) add('reports',{id:e.id,at:e.generated,actor:e.actor,action:'generate'},
          e.id,'/super-admin/reports','recorded',false)
      },
      cms:async()=>{
        cmsAuthorize(session,'cms:history:view',signal)
        const store=readCms()
        for(const id of contentIds) for(const e of store.pages[id]?.events??[]) add('cms',e,id,'/super-admin/cms')
      },
      settings:async()=>{
        for(let page=1;;page++) {const r=await d.settings.history({page},signal)
          for(const e of r.items) {
            const row=projectAudit('settings',e,e.setting,'/super-admin/settings/history')
            if(row) events.push({...row,summary:settingsCatalog[e.setting].label+' · '+e.previous+' → '+e.next})
          }
          if(page>=r.pages) break
        }
      },
    }
    for(const m of auditModules) {
      signal.throwIfAborted()
      if(!can(m)) continue
      try {await loaders[m]()} catch {signal.throwIfAborted();unavailable.push(m)}
    }
    return {events:uniqueAudit(events),unavailable,modules:auditModules.filter(can)}
  }
  return {
    snapshot:load,
    async list(q:AuditQuery,signal:AbortSignal) {
      return pageAudit(await load(signal),q)
    },
    async detail(id:string,signal:AbortSignal) {
      auth('activity:details:view',signal)
      if(id.length>340) return null
      return (await load(signal)).events.find(e=>e.id===id)??null
    },
    async exportCsv(q:AuditQuery,signal:AbortSignal) {
      auth('activity:export',signal)
      const {events,unavailable}=await load(signal)
      if(unavailable.length) throw Error('Some audit sources are unavailable. Retry before exporting.')
      const rows=filterAudit(events,q)
      if(!rows.length) throw Error('No matching events to export.')
      return csvRows([['Event reference','Timestamp UTC','Actor','Role','Module','Action','Target','Outcome'],
        ...rows.map(e=>[e.id,e.at,e.actor??'Unavailable',e.role??'Unavailable',auditLabels[e.module],e.action,e.target,e.outcome])])
    },
  }
}
export type ActivityAuditService=ReturnType<typeof createActivityAudit>
