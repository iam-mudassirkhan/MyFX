import type { PortalSession, Permission } from './domain'

export function hasPermission(session: PortalSession, permission: Permission) {
  switch (permission) {
    case 'platform:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes(permission)
    case 'clients:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'client:overview':
    case 'client:accounts':
    case 'client:kyc':
    case 'client:funds': return session.role === 'CLIENT' && session.permissions.includes(permission)
    default: return false
  }
}
