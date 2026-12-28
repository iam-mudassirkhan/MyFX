export const roleLanding = {
  CLIENT: '/client/dashboard',
  SUPER_ADMIN: '/super-admin/dashboard',
  ADMIN: '/admin/dashboard',
  SALES_AGENT: '/sales/dashboard',
} as const

export type Role = keyof typeof roleLanding
export const signInPath = '/sign-in'

export const roleLabels: Record<Role, string> = {
  CLIENT: 'Client',
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SALES_AGENT: 'Sales & Marketing',
}

export function portalRole(path: string): Role | undefined {
  return (Object.keys(roleLanding) as Role[]).find((role) => {
    const prefix = roleLanding[role].slice(0, -'/dashboard'.length)
    return path === prefix || path.startsWith(prefix + '/')
  })
}
