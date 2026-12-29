import { displayDate, useWorkspaceAction, useWorkspaceData } from './workspaceHooks'
import { useCallback, useState } from 'react'
import { Eye, EyeOff, Globe2, KeyRound, Monitor, ShieldCheck, UserRound } from 'lucide-react'
import { SiteLink } from '../../components/ui/SiteLink'
import { ActionFeedback, WorkspaceHeading, WorkspaceLoading, WorkspacePanel, type WorkspaceProps } from './shared'
import type { DisplayPreferences, SecurityActivity } from './model'
import './workspace.css'

const root = '/client/settings'
const sections = [
  ['', 'Settings'], ['/profile', 'My profile'], ['/security', 'Security'], ['/preferences', 'Preferences'], ['/notifications', 'Notification settings'],
] as const
const activityLabels: Record<SecurityActivity['type'], string> = {
  profile: 'Display name updated', password_demo: 'Password change simulated',
  mfa_demo: 'Two-factor preview updated', preferences: 'Preferences updated', contact_demo: 'Contact change requested (simulation)',
}
function SettingsNav({ path }: { path: string }) {
  return <nav className="workspace-tabs" aria-label="Settings navigation">{sections.map(([suffix, label]) =>
    <SiteLink key={suffix} href={root + suffix} aria-current={path === root + suffix ? 'page' : undefined}>{label}</SiteLink>)}</nav>
}
function Profile({ owner, service, revision }: WorkspaceProps) {
  const load = useCallback((signal: AbortSignal) => service.profile.get(owner, signal), [owner, service])
  const { state, retry } = useWorkspaceData(load, revision)
  const [name, setName] = useState<string | null>(null)
  const [kind, setKind] = useState<'email' | 'phone'>('email'), [contact, setContact] = useState('')
  const action = useWorkspaceAction()
  if (state.status !== 'success') return <WorkspaceLoading status={state.status} retry={retry} />
  const p = state.data
  return <>
    <WorkspacePanel><div className="workspace-profile"><span className="workspace-avatar">{p.displayName.split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()}</span>
      <div><h2>{p.displayName}</h2><p>Client ID · {p.clientId}</p></div></div>
      <dl className="workspace-facts"><div><dt>Email address</dt><dd>{p.email}</dd></div><div><dt>KYC verification</dt><dd>{p.verification}</dd></div>
        <div><dt>Partner status</dt><dd>{p.partner}</dd></div></dl>
      <SiteLink href="/client/kyc-verification">View KYC verification</SiteLink>
    </WorkspacePanel>
    <WorkspacePanel><h2><UserRound size={20} /> Personal information</h2>
      <p>Display names are editable. Verified identity details remain controlled by KYC review.</p>
      <form className="workspace-form" onSubmit={e => { e.preventDefault(); void action.run(async () => {
        await service.profile.update(owner, name ?? p.displayName, new AbortController().signal); setName(null)
      }, 'Display name updated.') }}>
        <label>Display name<input required minLength={2} maxLength={60} value={name ?? p.displayName} onChange={e => setName(e.target.value)} /></label>
        <button className="workspace-primary" disabled={action.busy || name === null}>Save display name</button>
      </form>
    </WorkspacePanel>
    <WorkspacePanel><h2>Contact change preview</h2><p>Simulate a pending verification request. Contact values are discarded and your login remains unchanged.</p>
      <form className="workspace-form" onSubmit={e => { e.preventDefault(); void action.run(async () => {
        await service.profile.requestContact(owner, kind, contact, new AbortController().signal); setContact('')
      }, 'Simulated contact request recorded as pending.') }}>
        <label>Contact type<select value={kind} onChange={e => { setKind(e.target.value as typeof kind); setContact('') }}>
          <option value="email">Email</option><option value="phone">Phone</option></select></label>
        <label>Sample {kind}<input required type={kind === 'email' ? 'email' : 'tel'} value={contact} onChange={e => setContact(e.target.value)}
          placeholder={kind === 'email' ? 'sample@example.com' : '+12345678901'} /></label>
        <button className="workspace-primary" disabled={action.busy}>Request verification preview</button>
      </form>
      {p.contactRequests.map(r => <p key={r.id}>{r.kind === 'email' ? 'Email' : 'Phone'} · Pending demonstration verification</p>)}
      <ActionFeedback text={action.feedback} />
    </WorkspacePanel>
  </>
}
function PasswordForm({ owner, service }: WorkspaceProps) {
  const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [confirm, setConfirm] = useState('')
  const [visible, setVisible] = useState(false)
  const action = useWorkspaceAction()
  return <WorkspacePanel><h2><KeyRound size={20} /> Password simulation</h2>
    <p>Use the shared demo password as the current value. This simulation never changes login credentials or stores passwords.</p>
    <form className="workspace-form" autoComplete="off" onSubmit={e => { e.preventDefault(); void action.run(async () => {
      await service.security.simulatePassword(owner, current, next, confirm, new AbortController().signal)
      setCurrent(''); setNext(''); setConfirm(''); setVisible(false)
    }, 'Simulation completed. No authentication credential was changed.') }}>
      {([['Current demo password', current, setCurrent], ['New demo password', next, setNext], ['Confirm demo password', confirm, setConfirm]] as const).map(([label, value, setter]) =>
        <label key={label}>{label}<input required type={visible ? 'text' : 'password'} autoComplete="off" maxLength={128}
          value={value} onChange={e => setter(e.target.value)} /></label>)}
      <small>New sample must contain 12–128 characters, uppercase, lowercase, a number and a symbol.</small>
      <button type="button" className="workspace-secondary" aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}{visible ? 'Hide passwords' : 'Show passwords'}</button>
      <button className="workspace-primary" disabled={action.busy}>Run password simulation</button>
      <ActionFeedback text={action.feedback} />
    </form>
  </WorkspacePanel>
}
function Security(props: WorkspaceProps) {
  const { owner, service, revision } = props
  const load = useCallback((signal: AbortSignal) => service.security.get(owner, signal), [owner, service])
  const { state, retry } = useWorkspaceData(load, revision)
  const action = useWorkspaceAction()
  const loadPrefs = useCallback((signal: AbortSignal) => service.preferences.get(owner, signal), [owner, service])
  const prefs = useWorkspaceData(loadPrefs, revision).state
  if (state.status !== 'success') return <WorkspaceLoading status={state.status} retry={retry} />
  const browser = /Firefox\//.test(navigator.userAgent) ? 'Firefox' : /Edg\//.test(navigator.userAgent) ? 'Edge'
    : /Chrome\//.test(navigator.userAgent) ? 'Chrome' : /Safari\//.test(navigator.userAgent) ? 'Safari' : 'Browser'
  return <>
    <PasswordForm {...props} />
    <WorkspacePanel><h2><ShieldCheck size={20} /> Two-factor authentication</h2>
      <p>Demonstration preference · {state.data.mfaPreview ? 'Preview enabled' : 'Preview disabled'}. No authenticator is enrolled and login protection is unchanged.</p>
      <button className="workspace-secondary" disabled={action.busy} onClick={() => void action.run(
        () => service.security.setMfaPreview(owner, !state.data.mfaPreview, new AbortController().signal), 'Preview preference updated.')}>
        {state.data.mfaPreview ? 'Disable' : 'Enable'} 2FA preview</button><ActionFeedback text={action.feedback} />
    </WorkspacePanel>
    <WorkspacePanel><h2><Monitor size={20} /> Current demonstration session</h2>
      <p>{browser} · {/Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Mobile device' : 'Desktop device'}</p>
      <p className="workspace-note">Browser information is approximate. Remote sessions and revocation require a backend.</p>
    </WorkspacePanel>
    <WorkspacePanel><h2>Security activity</h2>{state.data.activity.length ? <ul className="workspace-simple-list">
      {state.data.activity.map(a => <li key={a.id}><span>{activityLabels[a.type]}</span><time dateTime={a.at}>{displayDate(a.at, prefs.status === 'success' ? prefs.data : undefined)}</time></li>)}</ul>
      : <p>No demonstration security activity recorded.</p>}</WorkspacePanel>
  </>
}
function PreferenceForm({ initial, owner, service, notifications }: { initial: DisplayPreferences; owner: string; service: WorkspaceProps['service']; notifications: boolean }) {
  const [prefs, setPrefs] = useState(initial), action = useWorkspaceAction()
  return <WorkspacePanel><h2>{notifications ? 'In-app notifications' : 'Display preferences'}</h2>
    <form className="workspace-form" onSubmit={e => { e.preventDefault(); void action.run(
      () => service.preferences.update(owner, prefs, new AbortController().signal), 'Preferences saved.') }}>
      {notifications ? <>
        <label className="workspace-check"><input type="checkbox" checked={prefs.promotionalInApp}
          onChange={e => setPrefs({ ...prefs, promotionalInApp: e.target.checked })} /> Promotional notifications</label>
        <p>Financial, security and other important account updates remain enabled. Email, SMS and push delivery are unavailable.</p>
      </> : <>
        <label>Language<select value="en" disabled><option>English</option></select><small>English is currently supported.</small></label>
        <label>Display timezone<select value={prefs.timeZone} onChange={e => setPrefs({ ...prefs, timeZone: e.target.value as DisplayPreferences['timeZone'] })}>
          {['UTC', 'Europe/London', 'America/New_York', 'Asia/Dubai'].map(z => <option key={z}>{z}</option>)}</select></label>
        <label>Date format<select value={prefs.dateFormat} onChange={e => setPrefs({ ...prefs, dateFormat: e.target.value as DisplayPreferences['dateFormat'] })}>
          <option value="medium">Local medium</option><option value="iso">YYYY-MM-DD</option></select></label>
        <label>Number format<select value={prefs.numberFormat} onChange={e => setPrefs({ ...prefs, numberFormat: e.target.value as DisplayPreferences['numberFormat'] })}>
          <option value="en-US">English (US)</option><option value="en-GB">English (UK)</option></select></label>
        <p>Preview · {displayDate('2025-01-20T10:00:00Z', prefs)} · {new Intl.NumberFormat(prefs.numberFormat).format(12345.67)}</p>
        <small>Display settings do not change financial timestamps, reporting periods or currencies.</small>
      </>}
      <button className="workspace-primary" disabled={action.busy}>Save preferences</button><ActionFeedback text={action.feedback} />
    </form></WorkspacePanel>
}
function Preferences({ owner, service, revision, path }: WorkspaceProps) {
  const load = useCallback((signal: AbortSignal) => service.preferences.get(owner, signal), [owner, service])
  const { state, retry } = useWorkspaceData(load, revision)
  if (state.status !== 'success') return <WorkspaceLoading status={state.status} retry={retry} />
  return <PreferenceForm key={JSON.stringify(state.data)} initial={state.data} owner={owner} service={service} notifications={path.endsWith('/notifications')} />
}
export default function SettingsPages(props: WorkspaceProps) {
  const suffix = props.path.slice(root.length)
  const title = sections.find(([s]) => s === suffix)?.[1]
  return <div className="workspace-page"><WorkspaceHeading title={title ?? 'Settings unavailable'} description="Manage your Foxnance profile and demonstration settings." />
    <SettingsNav path={props.path} />
    {props.path === root && <SiteLink className="workspace-back" href="/client/dashboard">Back to dashboard</SiteLink>}
    {!title ? <p>This settings page is unavailable.</p> : suffix === '/profile' ? <Profile {...props} />
      : suffix === '/security' ? <Security {...props} />
      : suffix === '/preferences' || suffix === '/notifications' ? <Preferences key={suffix} {...props} />
      : <div className="workspace-categories">{sections.slice(1).map(([s, label], i) => <SiteLink key={s} href={root + s}>
          {i === 0 ? <UserRound size={20} /> : i === 1 ? <ShieldCheck size={20} /> : <Globe2 size={20} />}{label}</SiteLink>)}</div>}
  </div>
}
