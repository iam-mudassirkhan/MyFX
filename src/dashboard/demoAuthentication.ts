import type { AuthenticationService, PortalSession } from './domain'
import { dashboardDemoEnabled } from './config'
import { roleLanding, type Role } from './routes'
import { demoProfile } from './demoProfile'

import { clearAssistantSession } from '../assistant/session'

const sessionKey = 'foxnance.dashboard-demo.v1'
const demoRoles: Readonly<Record<string, Role>> = {
  'client@foxnance.com': 'CLIENT',
  'superadmin@foxnance.com': 'SUPER_ADMIN',
  'admin@foxnance.com': 'ADMIN',
  'sales@foxnance.com': 'SALES_AGENT',
}
let memoryRole: Role | null = null

function demoSession(role: Role): PortalSession {
  return {
    kind: 'demo',
    role,
    user: demoProfile(role),
    permissions: role === 'CLIENT' ? ['client:overview', 'client:accounts', 'client:kyc', 'client:funds']
      : role === 'SUPER_ADMIN' ? ['platform:view', 'withdrawals:view', 'withdrawals:review', 'withdrawals:history:view', 'deposits:view', 'deposits:review', 'deposits:history:view', 'kyc:view', 'kyc:review', 'kyc:history:view', 'trading-accounts:view', 'trading-accounts:history:view', 'trading-accounts:review', 'trading-accounts:notes:create', 'approvals:view', 'approvals:review', 'approvals:rules:view', 'approvals:rules:configure', 'approvals:history:view', 'roles:view', 'roles:create', 'roles:edit', 'roles:assign', 'roles:manage-status', 'roles:history:view', 'sales-team:view', 'sales-team:invite', 'sales-team:edit',
        'sales-team:manage-status', 'sales-team:assign', 'sales-team:history:view', 'admins:view', 'admins:invite', 'admins:edit', 'admins:manage-status',
        'admins:assign-role', 'admins:history:view', 'clients:view', 'clients:manage-status', 'clients:notes:view',
        'clients:notes:create', 'clients:assign', 'clients:history:view', 'clients:export',
        'financial-oversight:view', 'financial-oversight:history:view', 'financial-oversight:export',
        'reports:view', 'reports:generate', 'reports:export', 'reports:history:view',
        'cms:view', 'cms:edit', 'cms:review', 'cms:publish', 'cms:history:view',
        'system-settings:view', 'system-settings:edit', 'system-settings:history:view',
        'activity:view', 'activity:details:view', 'activity:export',
        'notifications:view', 'notifications:details:view', 'notifications:manage-read-state',
        'partners:view', 'partners:review', 'partners:notes:create', 'partners:history:view',
        'promotions:view', 'promotions:create', 'promotions:edit', 'promotions:manage-status',
        'promotions:participations:view', 'promotions:history:view'] : [],
  }
}

function save(role: Role | null) {
  clearAssistantSession()
  memoryRole = role
  try {
    if (role) sessionStorage.setItem(sessionKey, role)
    else sessionStorage.removeItem(sessionKey)
  } catch {
    // The demo remains usable until navigation reloads the document.
  }
}

export const demoAuthentication: AuthenticationService = {
  async signIn(email, password, signal) {
    signal.throwIfAborted()
    const address = email.trim().toLowerCase()
    if (!dashboardDemoEnabled || !Object.hasOwn(demoRoles, address) || password !== '123456') {
      throw new Error('Invalid demo credentials')
    }
    const role = demoRoles[address]
    save(role)
    return demoSession(role)
  },
  async restore() {
    if (!dashboardDemoEnabled) return null
    let role: string | null = memoryRole
    try { role = sessionStorage.getItem(sessionKey) } catch { /* Use the in-memory session. */ }
    return role && Object.hasOwn(roleLanding, role) ? demoSession(role as Role) : null
  },
  async signOut() {
    save(null)
  },
}
