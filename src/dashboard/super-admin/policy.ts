// Illustrative policy only. These rows never supply session grants.
export const actions = ['View', 'Create', 'Edit', 'Delete', 'Approve'] as const
type Action = typeof actions[number]
export const modules = {
  users: 'Users & Clients', accounts: 'Trading Accounts', deposits: 'Deposits', withdrawals: 'Withdrawals',
  kyc: 'KYC / Verification', promotions: 'Promotions', reports: 'Reports & Analytics',
  cms: 'CMS / Website Content', settings: 'System Settings',
}
export type Resource = keyof typeof modules
export type ControlRole = 'ADMIN' | 'SALES_AGENT'
export interface AccessRow {
  label: string
  resources: Resource[]
  actions: readonly Action[]
  scope: 'Assigned' | 'Platform' | 'Marketing'
}
const grants: Record<Resource, readonly Action[]> = {
  users: actions, accounts: ['View','Create','Edit','Delete'], deposits: ['View','Edit'],
  withdrawals: ['View','Edit'], kyc: ['View','Create','Edit'], promotions: ['View','Create','Edit'],
  reports: ['View'], cms: ['View'], settings: [],
}
const resources = Object.keys(modules) as Resource[]
const access: Record<ControlRole, AccessRow[]> = {
  ADMIN: resources.map(key => ({ label: modules[key], resources: [key], actions: grants[key], scope: 'Platform' })),
  SALES_AGENT: [
    { label: 'Leads & Referrals', resources: [], actions: ['View','Create','Edit'], scope: 'Assigned' },
    { label: 'Clients (Assigned)', resources: ['users'], actions: ['View','Edit'], scope: 'Assigned' },
    { label: 'IB / Partners', resources: [], actions: ['View','Create'], scope: 'Assigned' },
    { label: 'Promotions (View)', resources: ['promotions'], actions: ['View'], scope: 'Marketing' },
    { label: 'Promotions (Create)', resources: ['promotions'], actions: ['Create','Edit'], scope: 'Marketing' },
    { label: 'Marketing Reports', resources: ['reports'], actions: ['View'], scope: 'Marketing' },
    { label: 'Lead Export', resources: [], actions: [], scope: 'Assigned' },
    { label: 'Trading Accounts (View)', resources: ['accounts'], actions: [], scope: 'Assigned' },
    { label: 'Deposits / Withdrawals (View)', resources: ['deposits','withdrawals'], actions: [], scope: 'Assigned' },
  ],
}
export const matrixRoles = ['SUPER_ADMIN','ADMIN','SALES_AGENT'] as const
export function summarize(role: typeof matrixRoles[number], keys: Resource[], rows = access) {
  if (!keys.length || keys.some(key => !Object.hasOwn(modules, key))) return 'None'
  if (role === 'SUPER_ADMIN') return 'Full'
  const entries = rows[role]?.filter(r => r.resources.some(k => keys.includes(k)) && r.actions.length)
  if (!entries?.length) return 'None'
  return keys.every(key => entries.some(r => r.resources.includes(key) && r.scope === 'Platform' &&
    actions.every(a => r.actions.includes(a)))) ? 'Full' : 'Limited'
}
const rules = [
  ['Withdrawals','Withdrawals'], ['Promotions (Create / Edit)','Promotions'],
  ['KYC Rejection','KYC Rejection'], ['Bonus / Credit (Manual)','Bonus / Credit'],
  ['Lead Export (Client Data)','Lead Export'],
].map(([label, short]) => ({ label, short, required: true, approver: 'Super Admin' }))
const roles = [
  { label: 'Super Admin', count: 1, level: 'Full preview' },
  { label: 'Admin', count: 1, level: 'Configurable' },
  { label: 'Sales & Marketing', count: 1, level: 'Assigned' },
  { label: 'Support', count: 0, level: 'Operational' },
  { label: 'Compliance', count: 0, level: 'KYC & Risk' },
]
export interface PolicyPreview { roles: typeof roles; rules: typeof rules; access: Record<ControlRole, AccessRow[]> }
export const previewPolicy: PolicyPreview = { roles, rules, access }
