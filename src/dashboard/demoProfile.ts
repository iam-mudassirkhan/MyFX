import type { UserProfile } from './domain'
import { roleLabels, type Role } from './routes'

export function demoProfile(role: Role): UserProfile {
  return {
    id: 'demo-' + role.toLowerCase(),
    name: role === 'CLIENT' ? 'John Doe' : 'Demo ' + roleLabels[role],
    initials: role === 'CLIENT' ? 'JD' : role === 'SUPER_ADMIN' ? 'SA' : 'FX',
    clientReference: role === 'CLIENT' ? 'FX10045678' : undefined,
    language: 'en',
  }
}
