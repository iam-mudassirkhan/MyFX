import { dashboardDemoEnabled } from '../dashboard/config'
import { roleLanding } from '../dashboard/routes'

// The server owns authentication and session cookies. Only same-origin routes are accepted.
const path = import.meta.env.VITE_LOGIN_PATH
const loginPath = typeof path === 'string' && /^\/(?!\/)[a-zA-Z0-9/_-]+$/.test(path) ? path : undefined
export const demoLoginAvailable = dashboardDemoEnabled && !loginPath
export const loginAvailable = Boolean(loginPath) || demoLoginAvailable

export async function signIn(email: string, password: string, signal: AbortSignal) {
  if (demoLoginAvailable) {
    const { demoAuthentication } = await import('../dashboard/demoAuthentication')
    const session = await demoAuthentication.signIn(email, password, signal)
    return roleLanding[session.role]
  }
  if (!loginPath) throw new Error('Login is not configured')
  const response = await fetch(loginPath, {
    method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify({ email, password }),
  })
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('Login failed')
  const result: unknown = await response.json()
  if (!result || typeof result !== 'object' || !('status' in result) || result.status !== 'authenticated') throw new Error('Login failed')
}
