import { useCallback, useState } from 'react'
import { usePortalResource } from '../usePortalResource'
import { ResourceStatus } from '../ResourceStatus'
import type { RoleManagement } from './roleManagement'
import { Check, Minus, X, LockKeyhole, Plus, ShieldCheck } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { useCardTilt } from '../../hooks/useCardTilt'
import { roleLabels } from '../routes'
import { ControlChart } from './icons'
import { nav } from './navigation'
import { actions, matrixRoles, summarize, modules, type ControlRole, type PolicyPreview, type Resource } from './policy'
import { Details, Panel, Table } from './Panel'

function Roles({service,revision}: {service:RoleManagement;revision:number}) {
  const load=useCallback((signal:AbortSignal)=>service.list({size:10},signal),[service])
  const resource=usePortalResource(load,revision,true)
  return <Panel title="Role Management" description="Current simulated templates and staff relationships."
    tools={<SiteLink href={nav.roles.path} className="portal-primary"><Plus size={13}/> Add Role</SiteLink>}>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      <Table name="Role summaries" columns={['Role','Users','Classification','Status','Actions']}>
        {resource.state.data.items.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.assigned}</td><td>{r.system?'System':'Custom'}</td>
          <td><span className={'sa-badge '+(r.active?'positive':'')}>{r.active?'Active':'Inactive'}</span></td>
          <td><Details label={r.name}><p>{r.description}</p><p>{r.grants.length} preview permissions. Session grants remain unchanged.</p>
            <SiteLink href={'/super-admin/roles/'+encodeURIComponent(r.id)} className="portal-primary">View role</SiteLink></Details></td></tr>)}
      </Table>}
  </Panel>
}
function Access({initial,access}: Pick<PolicyPreview,'access'> & {initial:ControlRole}) {
  const [role,setRole]=useState(initial)
  const title = initial==='ADMIN'?'Admin Access Controls':'Sales Dashboard Controls'
  return <Panel className="sa-access" title={title} description={role==='ADMIN'?'Read-only preview of Admin permissions.':'Preview · Assigned clients & marketing.'}
    tools={<select aria-label={title+' role'} value={role} onChange={e=>setRole(e.target.value as ControlRole)}>
      {(['ADMIN','SALES_AGENT'] as const).map(key=><option key={key} value={key}>Role: {roleLabels[key]}</option>)}</select>}>
    <Table name={title} columns={['Module / Section',...actions]}>
      {access[role].map((row,index)=>{
        const Icon = row.resources.length ? nav[row.resources[0]].icon : index===0?nav.users.icon:index===2?nav.partners.icon:nav.reports.icon
        return <tr key={row.label}><td><Icon size={12} aria-hidden/>{row.label}</td>
          {actions.map(a=><td key={a}><span className="sa-box" role="checkbox" aria-checked={row.actions.includes(a)}
            aria-readonly="true" aria-label={row.label+' · '+a+' · '+row.scope}>
            {row.actions.includes(a) && <Check size={11} strokeWidth={3.5} aria-hidden/>}</span></td>)}</tr>
      })}
    </Table>
  </Panel>
}
function Rules({rules}:Pick<PolicyPreview,'rules'>) {
  return <>
    <Panel title="Approval Rules" description="Sample Super Admin approval rules."
      tools={<SiteLink href={nav.approvals.path} className="portal-primary">Edit Rules</SiteLink>}>
      <Table name="Approval rules" columns={['Action / Request Type','Approval','Approver','Status']}>
        {rules.map(r=><tr key={r.label}><td>{r.label}</td><td><span className="sa-badge negative">{r.required?'Yes':'No'}</span></td>
          <td>{r.approver}</td><td><span className="sa-badge positive">Preview</span></td></tr>)}
      </Table>
    </Panel>
    <Panel title="Restricted Actions" description="Read-only policy preview." tools={<SiteLink className="portal-primary" href={nav.approvals.path}>Configure</SiteLink>}>
      <ul className="sa-locks">{rules.map(r=><li key={r.label}>
        <LockKeyhole size={14}/>{r.short} {r.short.endsWith('s')?'require':'requires'} {r.short==='Withdrawals'?'Super Admin ':''}approval
        <span role="switch" aria-checked={r.required} aria-readonly="true" aria-label={r.short+' approval preview'}/>
      </li>)}</ul>
    </Panel></>
}
const groups:Resource[][] = [['users'],['accounts'],['deposits','withdrawals'],['kyc'],['promotions'],['reports'],['settings']]
function Matrix({access}:Pick<PolicyPreview,'access'>) {
  return <Panel title="Permission Matrix (Overview)" description="Preview · Green full, amber limited, red none." className="sa-matrix">
    <Table name="Access by role" columns={['Module','Super Admin','Admin','Sales & Mkt']}>
      {groups.map(keys=><tr key={keys[0]}><td>{keys.length>1?'Deposits & Withdrawals':modules[keys[0]]}</td>
        {matrixRoles.map(role=>{
          const level=summarize(role,keys,access)
          const Icon={Full:Check,Limited:Minus,None:X}[level]
          return <td key={role}><span className={'sa-level '+level} role="img" aria-label={level+' access'} title={level+' access'}>
            <Icon size={12} strokeWidth={3} aria-hidden/></span></td>
        })}</tr>)}
    </Table>
  </Panel>
}
const quick = [
  [nav.users,'Manage Users',nav.users.icon], [nav.roles,'Manage Roles',nav.admins.icon],
  [nav.approvals,'Approval Center',ShieldCheck],[nav.settings,'System Settings',nav.settings.icon],
  [nav.logs,'View Logs',nav.logs.icon],[nav.reports,'Platform Reports',ControlChart],
] as const
function QuickControls() {
  const ref=useCardTilt('.sa-tile')
  return <Panel title="Quick Controls"><div ref={ref} className="sa-quick">
    {quick.map(([link,label,Icon])=><GlassPanel className="sa-tile" key={label}>
      <SiteLink href={link.path}><Icon size={22} strokeWidth={1.6}/>{label}</SiteLink>
    </GlassPanel>)}</div></Panel>
}
export function Controls({policy,roles,revision}: {policy:PolicyPreview;roles:RoleManagement;revision:number}) {
  return <>
    <div className="sa-management"><Roles service={roles} revision={revision}/><Access initial="ADMIN" access={policy.access}/>
      <Access initial="SALES_AGENT" access={policy.access}/></div>
    <div className="sa-policies"><Rules rules={policy.rules}/><Matrix access={policy.access}/><QuickControls/></div>
  </>
}
