import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, Globe2, Mail, UserRound } from 'lucide-react'
import { getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js'
import { Modal } from '../ui/Modal'
import { locationCountries, phoneCountries } from '../../data/signupCountries'
import { emailSignupAvailable, googleSignupPath, startEmailSignup, verifyEmailSignup } from '../../auth/signupApi'
import '../../styles/signup.css'

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" width="19" height="19" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.251-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.909c1.702-1.567 2.683-3.874 2.683-6.614Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.468-.806 5.957-2.181l-2.909-2.258c-.806.54-1.836.86-3.048.86-2.344 0-4.328-1.583-5.037-3.711H.957v2.332A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.963 10.71a5.41 5.41 0 0 1 0-3.42V4.958H.957a9.004 9.004 0 0 0 0 8.084l3.006-2.332Z" />
      <path fill="#EA4335" d="M9 3.579c1.322 0 2.508.454 3.442 1.345l2.581-2.581C13.464.891 11.426 0 9 0A9 9 0 0 0 .957 4.958L3.963 7.29C4.672 5.162 6.656 3.579 9 3.579Z" />
    </svg>
  )
}

function localToday() {
  const now = new Date()
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}

export default function SignupDialog({ onClose, onLogin, accountName }: {
  onClose: () => void
  onLogin: () => void
  accountName?: string
}) {
  const [phoneCountry, setPhoneCountry] = useState<CountryCode | ''>('')
  const [phoneError, setPhoneError] = useState('')
  const [notice, setNotice] = useState('')
  const [googleNotice, setGoogleNotice] = useState('')
  const [stage, setStage] = useState<'details' | 'code' | 'complete'>('details')
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (stage !== 'details') document.getElementById('signup-step-heading')?.focus()
  }, [stage])

  async function submitDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setNotice('')
    const form = event.currentTarget
    const data = new FormData(form)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    const fullName = field('fullName')
    if (!fullName) {
      setNotice('Please enter your full name.')
      form.querySelector<HTMLInputElement>('#signup-name')?.focus()
      return
    }
    const input = field('phone')
    const phone = phoneCountry && /^\+?[\d\s().-]+$/.test(input)
      ? parsePhoneNumberFromString(input, phoneCountry)
      : undefined
    if (!phone || !phoneCountry || phone.countryCallingCode !== getCountryCallingCode(phoneCountry) || !phone.isPossible()) {
      setPhoneError('Enter a valid phone number for the selected country code.')
      form.querySelector<HTMLInputElement>('#signup-phone')?.focus()
      return
    }
    setPhoneError('')
    if (!emailSignupAvailable) {
      setNotice('Email verification is not connected yet. Your details have not been sent.')
      return
    }
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    try {
      await startEmailSignup({
        fullName,
        phone: phone.number,
        countryOfBirth: field('birthCountry'),
        countryOfResidence: field('residenceCountry'),
        email: field('email'),
        dateOfBirth: field('dateOfBirth'),
      }, controller.signal)
      if (!controller.signal.aborted) {
        setEmail(field('email'))
        setStage('code')
      }
    } catch {
      if (!controller.signal.aborted) setNotice('We could not start email verification. Please try again later.')
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  async function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const code = String(new FormData(event.currentTarget).get('code') ?? '')
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setNotice('')
    try {
      await verifyEmailSignup(code, controller.signal)
      if (!controller.signal.aborted) setStage('complete')
    } catch {
      if (!controller.signal.aborted) setNotice('We could not verify that code. Check it or start again.')
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  function googleSignup() {
    if (googleSignupPath) window.location.assign(googleSignupPath)
    else setGoogleNotice('Google sign-up is not connected yet. No information has been sent.')
  }

  return (
    <Modal onClose={onClose} className="signup-dialog registration-dialog">
      <div className="login-brand" aria-hidden="true">
        <img src="/foxnance/brand.webp" alt="" width="580" height="192" />
        <span>Account access</span>
      </div>
      <div className="signup-header">
        <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Create your account</h2>
        <p>{accountName ? 'Get started with ' + accountName + '.' : 'Enter your details to get started with Foxnance.'}</p>
      </div>
      {stage === 'details' && (
        <>
          <button type="button" className="signup-google" onClick={googleSignup} disabled={pending}>
            <GoogleMark /> Sign up with Google
          </button>
          {googleNotice && <p className="signup-notice" role="status">{googleNotice}</p>}
          <div className="signup-divider"><span>or continue with email</span></div>
          <form className="signup-form" onSubmit={submitDetails} onChange={() => { setNotice(''); setPhoneError(''); setGoogleNotice('') }} aria-busy={pending}>
            <fieldset disabled={pending}>
              <legend className="signup-legend"><UserRound size={16} aria-hidden="true" />Personal details</legend>
              <div className="signup-grid">
                <label className="signup-field" htmlFor="signup-name">
                  <span>Full name</span>
                  <input id="signup-name" name="fullName" autoComplete="name" placeholder="Your full name" required maxLength={120} />
                </label>
                <label className="signup-field" htmlFor="signup-birth-date">
                  <span>Date of birth</span>
                  <input id="signup-birth-date" name="dateOfBirth" type="date" autoComplete="bday" max={localToday()} required />
                </label>
              </div>
            </fieldset>
            <fieldset disabled={pending}>
              <legend className="signup-legend"><Mail size={16} aria-hidden="true" />Contact details</legend>
              <div className="signup-grid">
                <label className="signup-field" htmlFor="signup-email">
                  <span>Email address</span>
                  <input id="signup-email" name="email" type="email" autoComplete="email" placeholder="name@example.com" required maxLength={254} />
                </label>
                <div className="signup-field">
                  <label htmlFor="signup-phone">Phone number</label>
                  <div className="signup-phone">
                    <div className="signup-dial">
                      <span aria-hidden="true">{phoneCountry ? '+' + getCountryCallingCode(phoneCountry) : 'Code'}</span>
                      <ChevronDown size={15} aria-hidden="true" />
                      <select
                        aria-label="Phone country code" name="phoneCountry" autoComplete="off"
                        value={phoneCountry} onChange={(event) => setPhoneCountry(event.target.value as CountryCode | '')} required
                        title={phoneCountries.find(({ code }) => code === phoneCountry)?.name ?? 'Choose a phone country code'}
                      >
                        <option value="">Choose country code</option>
                        {phoneCountries.map(({ code, name, dialCode }) => <option key={code} value={code}>{name} (+{dialCode})</option>)}
                      </select>
                    </div>
                    <input
                      id="signup-phone" name="phone" type="tel" autoComplete="tel-national" placeholder="Phone number"
                      aria-invalid={phoneError ? true : undefined} aria-describedby={phoneError ? 'signup-phone-error' : undefined}
                      required maxLength={32}
                    />
                  </div>
                  {phoneError && <span id="signup-phone-error" className="signup-error" role="alert">{phoneError}</span>}
                </div>
              </div>
            </fieldset>
            <fieldset disabled={pending}>
              <legend className="signup-legend"><Globe2 size={16} aria-hidden="true" />Country details</legend>
              <div className="signup-grid">
                {[
                  ['birthCountry', 'Country of birth'],
                  ['residenceCountry', 'Country of residence'],
                ].map(([name, label]) => (
                  <label className="signup-field" htmlFor={'signup-' + name} key={name}>
                    <span>{label}</span>
                    <select id={'signup-' + name} name={name} autoComplete={name === 'residenceCountry' ? 'country' : 'off'} required>
                      <option value="">Select country</option>
                      {locationCountries.map(({ code, name: country }) => <option key={code} value={code}>{country}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </fieldset>
            {notice && <p className="signup-notice" role="status">{notice}</p>}
            <div className="signup-actions">
              <button className="fx-button fx-primary" type="submit" disabled={pending}>
                {pending ? 'Please wait…' : 'Continue to email verification'}
              </button>
            </div>
          </form>
          <div className="signup-switch registration-switch">Already have an account? <button type="button" onClick={onLogin} disabled={pending}>Log in</button></div>
        </>
      )}
      {stage === 'code' && (
        <form className="signup-step" onSubmit={submitCode} aria-busy={pending}>
          <h3 id="signup-step-heading" tabIndex={-1}>Verify your email</h3>
          <p>Enter the verification code sent to {email}.</p>
          <label className="signup-field" htmlFor="signup-code">
            <span>Verification code</span>
            <input id="signup-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
          </label>
          {notice && <p className="signup-notice" role="status">{notice}</p>}
          <div className="signup-actions">
            <button className="fx-button fx-primary" type="submit" disabled={pending}>{pending ? 'Verifying…' : 'Verify email'}</button>
            <button className="fx-button fx-outline" type="button" disabled={pending} onClick={() => { setStage('details'); setNotice(''); setEmail('') }}>Start again</button>
          </div>
        </form>
      )}
      {stage === 'complete' && (
        <div className="signup-step">
          <h3 id="signup-step-heading" tabIndex={-1}>Account created</h3>
          <p>Your email has been verified and your account has been created.</p>
          <button className="fx-button fx-primary" type="button" onClick={onClose}>Done</button>
        </div>
      )}
    </Modal>
  )
}
