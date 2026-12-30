export const roleScopes=['own','assigned','platform'] as const
export type RoleScope=typeof roleScopes[number]
export type StaffCategory='admin'|'sales'
export type CatalogCategory=StaffCategory|'owner'
export type CatalogAction='view'|'create'|'edit'|'export'|'configure'|'approve'|'reject'|'settle'|'manage'
export const resourceNames={
  clients:'Users & Clients',admins:'Admin Management','sales-team':'Sales Team',accounts:'Trading Accounts',
  kyc:'KYC / Verification',deposits:'Deposits',withdrawals:'Withdrawals',transactions:'Financial Transactions',
  partners:'IB / Partners',promotions:'Promotions',reports:'Reports & Analytics',cms:'CMS / Website Content',
  settings:'System Settings',roles:'Roles & Permissions',approvals:'Approval Center',activity:'Activity Logs',notifications:'Notifications',
} as const
export type CatalogResource=keyof typeof resourceNames
export type CatalogKey=`${CatalogResource}:${CatalogAction}`
export type PermissionDefinition={
  key:CatalogKey;resource:CatalogResource;action:CatalogAction;scopes:readonly RoleScope[]
  categories:readonly CatalogCategory[];description:string;configurable:boolean;dependencies:readonly CatalogKey[];restriction?:string
}
type Spec={action:CatalogAction;scopes?:readonly RoleScope[];restricted?:string}
const P=['platform'] as const, PA=['platform','assigned'] as const, O=['own'] as const
const view=(scopes:readonly RoleScope[]=P):Spec=>({action:'view',scopes})
const action=(a:CatalogAction,scopes:readonly RoleScope[]=P):Spec=>({action:a,scopes})
const restricted=(a:CatalogAction):Spec=>({action:a,restricted:'Execution and privileged controls require a future server approval policy.'})
const specs:Record<CatalogResource,readonly Spec[]>={
  clients:[view(PA),action('edit',PA),action('export')],admins:[view(),action('create'),action('edit')],
  'sales-team':[view(),action('create'),action('edit')],accounts:[view(PA),action('create'),action('edit')],
  kyc:[view(PA),action('edit'),restricted('approve'),restricted('reject')],
  deposits:[view(PA),restricted('approve'),restricted('settle')],
  withdrawals:[view(PA),restricted('approve'),restricted('reject'),restricted('settle')],
  transactions:[view(PA),action('export')],partners:[view(PA),action('edit')],
  promotions:[view(PA),action('create'),action('edit')],reports:[view(PA),action('export')],
  cms:[view(),action('edit')],settings:[view(),restricted('configure')],
  roles:[view(),restricted('manage')],approvals:[view(),restricted('approve'),restricted('reject')],
  activity:[view(),action('export')],notifications:[view(O)],
}
const salesResources=new Set<CatalogResource>(['clients','accounts','kyc','deposits','withdrawals','transactions','partners','promotions','reports','notifications'])
const verbs:Record<CatalogAction,string>={view:'View',create:'Create',edit:'Edit',export:'Export',configure:'Configure',
  approve:'Approve',reject:'Reject',settle:'Settle',manage:'Manage'}
export const actionNames=verbs
export const catalog:readonly PermissionDefinition[]=Object.entries(specs).flatMap(([raw,items])=>{
  const resource=raw as CatalogResource
  return items.map(spec=>{
    const key=`${resource}:${spec.action}` as CatalogKey
    const scopes=spec.scopes ?? P
    const categories:CatalogCategory[]=['admins','roles','settings','approvals'].includes(resource)?['owner']:['owner','admin']
    if(salesResources.has(resource) && spec.action==='view' && (scopes.includes('assigned') || scopes.includes('own'))) categories.push('sales')
    return {key,resource,action:spec.action,scopes,categories,description:`${verbs[spec.action]} ${resourceNames[resource]}.`,
      configurable:!spec.restricted,dependencies:spec.action==='view'?[]:[`${resource}:view` as CatalogKey],
      ...(spec.restricted?{restriction:spec.restricted}:{})}
  })
})
export const definition=(key:string)=>catalog.find(p=>p.key===key)
export type Grant={key:CatalogKey;scope:RoleScope}
export function allowedScopes(p:PermissionDefinition,category:StaffCategory):readonly RoleScope[] {
  if(!p.configurable || !p.categories.includes(category)) return []
  if(category==='sales') return p.scopes.filter(s=>s==='assigned' || s==='own')
  return p.scopes
}
export function validateGrants(grants:readonly Grant[],category:StaffCategory):string|null {
  if(!['admin','sales'].includes(category) || !Array.isArray(grants)) return 'Invalid template category.'
  const seen=new Set<string>()
  for(const g of grants) {
    if(!g || typeof g.key!=='string' || seen.has(g.key)) return 'Duplicate or invalid permission.'
    const p=definition(g.key)
    if(!p || !allowedScopes(p,category).includes(g.scope)) return 'Unsupported permission or scope.'
    seen.add(g.key)
  }
  for(const g of grants) for(const dep of definition(g.key)?.dependencies ?? []) {
    const parent=grants.find(x=>x.key===dep)
    if(!parent || !(parent.scope===g.scope || parent.scope==='platform')) return 'Required view permission and compatible scope are missing.'
  }
  return null
}
export function compareGrants(before:readonly Grant[],after:readonly Grant[]) {
  return {shared:after.filter(a=>before.some(b=>b.key===a.key && b.scope===a.scope)),
    added:after.filter(a=>!before.some(b=>b.key===a.key)),removed:before.filter(b=>!after.some(a=>a.key===b.key)),
    scopes:after.flatMap(a=>{const b=before.find(x=>x.key===a.key);return b && b.scope!==a.scope?[{key:a.key,from:b.scope,to:a.scope}]:[]})}
}
export function scopeAllows(scope:RoleScope,resource:{ownerId?:string;assignedStaffIds?:readonly string[]},actorId:string) {
  if(!actorId) return false
  if(scope==='platform') return true
  if(scope==='own') return resource.ownerId===actorId
  if(scope==='assigned') return resource.assignedStaffIds?.includes(actorId) ?? false
  return false
}
