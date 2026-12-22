export type SignupDetails = {
  fullName: string
  phone: string
  countryOfBirth: string
  countryOfResidence: string
  email: string
  dateOfBirth: string
}

// Accept only same-origin paths. Credentials and OAuth secrets belong on the server.
function endpoint(value: unknown): string | undefined {
  return typeof value === 'string' && /^\/(?!\/)[a-zA-Z0-9/_-]+$/.test(value) ? value : undefined
}

const startPath = endpoint(import.meta.env.VITE_SIGNUP_START_PATH)
const verifyPath = endpoint(import.meta.env.VITE_SIGNUP_VERIFY_PATH)
export const googleSignupPath = endpoint(import.meta.env.VITE_SIGNUP_GOOGLE_PATH)
export const emailSignupAvailable = Boolean(startPath && verifyPath)

async function post(path: string, payload: object, expectedStatus: string, signal: AbortSignal) {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify(payload),
    signal,
  })
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Signup service unavailable')
  }
  const result: unknown = await response.json()
  if (!result || typeof result !== 'object' || !('status' in result) || result.status !== expectedStatus) {
    throw new Error('Unexpected signup response')
  }
}

export function startEmailSignup(details: SignupDetails, signal: AbortSignal) {
  if (!startPath || !verifyPath) throw new Error('Email signup is not configured')
  return post(startPath, details, 'code_sent', signal)
}

export function verifyEmailSignup(code: string, signal: AbortSignal) {
  if (!verifyPath || !startPath) throw new Error('Email signup is not configured')
  return post(verifyPath, { code }, 'account_created', signal)
}
