import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { demoLoginAvailable, loginAvailable, signIn } from '../../auth/loginApi'
import { visit } from '../../routing'
import '../../styles/signup.css'

export function LoginDialog({ onClose, onSignUp, accountName }: { onClose: () => void; onSignUp: () => void; accountName?: string }) {
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    if (!loginAvailable) {
      setNotice('Login is not connected yet. Your credentials have not been sent.')
      return
    }
    const data = new FormData(event.currentTarget)
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setNotice('')
    try {
      const destination = await signIn(String(data.get('email')), String(data.get('password')), controller.signal)
      if (!controller.signal.aborted) {
        if (destination) visit(new URL(destination, location.origin))
        else onClose()
      }
    } catch {
      if (!controller.signal.aborted) setNotice('Unable to log in. Check your details and try again.')
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <Modal onClose={onClose} className="signup-dialog login-dialog">
      <div className="login-brand" aria-hidden="true">
        <img src="/foxnance/brand.webp" alt="" width="580" height="192" />
        <span>Account access</span>
      </div>
      <div className="signup-header">
        <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Log in</h2>
        <p>{accountName ? 'Log in to continue with ' + accountName + '.' : 'Welcome back to Foxnance.'}</p>
      </div>
      <form className="signup-form login-form" onSubmit={submit} aria-busy={pending}>
        <label className="signup-field">Email address
          <span className="login-input"><Mail size={19} aria-hidden="true" />
            <input name="email" type="email" autoComplete="username" placeholder="name@example.com" required />
          </span>
        </label>
        <div className="signup-field"><label htmlFor="login-password">Password</label>
          <span className="login-input"><LockKeyhole size={19} aria-hidden="true" />
            <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required />
            <button type="button" className="login-reveal" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </span>
        </div>
        {notice && <p className="signup-notice" role={loginAvailable ? 'alert' : 'status'}>{notice}</p>}
        {demoLoginAvailable && <p className="login-availability">Demo access only. Use your assigned demo credentials.</p>}
        {!loginAvailable && <p className="login-availability">Account login is being connected. Credentials will not be sent yet.</p>}
        <div className="signup-actions"><button className="fx-button fx-primary" disabled={pending}>{pending ? 'Logging in…' : 'Log in'}</button></div>
      </form>
      <div className="signup-switch">New to Foxnance? <button type="button" onClick={onSignUp}>Sign up</button></div>
    </Modal>
  )
}
