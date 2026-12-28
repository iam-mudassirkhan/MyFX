import type { PortalSession, Permission } from './domain'

export function hasPermission(session: PortalSession, permission: Permission) {
  return session.permissions.includes(permission)
}
