// The server owns authentication and session cookies. Only same-origin routes are accepted.
const path = import.meta.env.VITE_LOGIN_PATH
const loginPath = typeof path === 'string' && /^\/(?!\/)[a-zA-Z0-9/_-]+$/.test(path) ? path : undefined
export const loginAvailable = Boolean(loginPath)

export async function signIn(email: string, password: string, signal: AbortSignal) {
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
