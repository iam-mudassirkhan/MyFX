import type { AuthenticationService, PortalSession } from './domain'
import { dashboardDemoEnabled } from './config'
import { roleLabels, roleLanding, type Role } from './routes'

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
    user: {
      id: 'demo-' + role.toLowerCase(),
      name: role === 'CLIENT' ? 'John Doe' : 'Demo ' + roleLabels[role],
      initials: role === 'CLIENT' ? 'JD' : 'FX',
      clientReference: role === 'CLIENT' ? 'FX10045678' : undefined,
      language: 'en',
    },
    permissions: role === 'CLIENT' ? ['client:overview', 'client:accounts', 'client:kyc', 'client:funds'] : [],
  }
}

function save(role: Role | null) {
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
