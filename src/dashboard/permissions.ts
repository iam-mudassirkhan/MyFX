import type { PortalSession, Permission } from './domain'

export function hasPermission(session: PortalSession, permission: Permission):boolean {
  switch (permission) {
    case 'notifications:view': return session.role==='SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'notifications:details:view':
    case 'notifications:manage-read-state': return hasPermission(session,'notifications:view') && session.permissions.includes(permission)
    case 'activity:view': return session.role==='SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'activity:details:view':
    case 'activity:export': return hasPermission(session,'activity:view') && session.permissions.includes(permission)
    case 'system-settings:view': return session.role==='SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'system-settings:edit':
    case 'system-settings:history:view': return hasPermission(session,'system-settings:view') && session.permissions.includes(permission)
    case 'cms:view': return session.role==='SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'cms:edit':
    case 'cms:review':
    case 'cms:publish':
    case 'cms:history:view': return hasPermission(session,'cms:view') && session.permissions.includes(permission)
    case 'reports:view': return session.role==='SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'reports:generate':
    case 'reports:export':
    case 'reports:history:view':
      return hasPermission(session,'reports:view') && session.permissions.includes(permission)
    case 'platform:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes(permission)
    case 'promotions:view': return session.role==='SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'promotions:create':
    case 'promotions:edit':
    case 'promotions:manage-status':
    case 'promotions:participations:view':
    case 'promotions:history:view':
      return hasPermission(session,'promotions:view') && session.permissions.includes(permission)
    case 'partners:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes(permission)
    case 'partners:review':
    case 'partners:notes:create':
    case 'partners:history:view':
      return hasPermission(session,'partners:view') && session.permissions.includes(permission)
    case 'clients:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'financial-oversight:view':
      return session.role==='SUPER_ADMIN' && ['platform:view','clients:view','deposits:view','withdrawals:view','trading-accounts:view',permission].every(p=>session.permissions.includes(p as Permission))
    case 'financial-oversight:history:view':
    case 'financial-oversight:export':
      return session.role==='SUPER_ADMIN' && hasPermission(session,'financial-oversight:view') && session.permissions.includes(permission)
    case 'deposits:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes(permission)
    case 'deposits:review':
    case 'deposits:history:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes('deposits:view') && session.permissions.includes(permission)
    case 'withdrawals:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes(permission)
    case 'withdrawals:review':
    case 'withdrawals:history:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes('withdrawals:view') && session.permissions.includes(permission)
    case 'kyc:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes(permission)
    case 'kyc:review':
    case 'kyc:history:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes('kyc:view') && session.permissions.includes(permission)
    case 'trading-accounts:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes(permission)
    case 'trading-accounts:history:view':
    case 'trading-accounts:review':
    case 'trading-accounts:notes:create':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes('clients:view') && session.permissions.includes('trading-accounts:view') && session.permissions.includes(permission)
    case 'roles:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'approvals:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'approvals:review':
    case 'approvals:rules:view':
    case 'approvals:history:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') &&
        session.permissions.includes('approvals:view') && session.permissions.includes(permission)
    case 'approvals:rules:configure':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') &&
        session.permissions.includes('approvals:view') && session.permissions.includes('approvals:rules:view') && session.permissions.includes(permission)
    case 'roles:create':
    case 'roles:edit':
    case 'roles:assign':
    case 'roles:manage-status':
    case 'roles:history:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') &&
        session.permissions.includes('roles:view') && session.permissions.includes(permission)
    case 'sales-team:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'sales-team:invite':
    case 'sales-team:edit':
    case 'sales-team:manage-status':
    case 'sales-team:assign':
    case 'sales-team:history:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') &&
        session.permissions.includes('sales-team:view') && session.permissions.includes(permission)
    case 'admins:view': return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') && session.permissions.includes(permission)
    case 'admins:invite':
    case 'admins:edit':
    case 'admins:manage-status':
    case 'admins:assign-role':
    case 'admins:history:view':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') &&
        session.permissions.includes('admins:view') && session.permissions.includes(permission)
    case 'clients:manage-status':
    case 'clients:notes:view':
    case 'clients:notes:create':
    case 'clients:assign':
    case 'clients:history:view':
    case 'clients:export':
      return session.role === 'SUPER_ADMIN' && session.permissions.includes('platform:view') &&
        session.permissions.includes('clients:view') && session.permissions.includes(permission)
    case 'client:overview':
    case 'client:accounts':
    case 'client:kyc':
    case 'client:funds': return session.role === 'CLIENT' && session.permissions.includes(permission)
    default: return false
  }
}
