import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { useCardTilt } from '../hooks/useCardTilt'
import { destinations } from './navigation'
import { money } from './format'
import { ResourceStatus } from './ResourceStatus'
import { usePortalResource } from './usePortalResource'
import { useVerificationRevision } from './useAccountRevision'
import type { PortalServices, PortalSession } from './domain'
import type { AccountCreationResult, AccountCreationService, AccountKind, CreationDraft, CreationEligibility, CreationErrors, CreationOptions } from './creationDomain'
import type { VerificationStatus } from './kycDomain'
import { statusGuidance } from './kycPresentation'
import './account-creation.css'

type Step = 'configure' | 'review' | 'success'
const kindLabel = (kind: AccountKind) => kind === 'live' ? 'Live' : 'Demo'

function defaultDraft(kind: AccountKind, options: CreationOptions): CreationDraft {
  const type = options.types[0]
  return {
    kind, typeId: type?.id ?? '', platform: 'MT5', currency: type?.currency ?? 'USD',
    leverage: type?.maxLeverage ?? '', virtualBalanceMinor: kind === 'demo' ? options.demoBalances[1]?.minor ?? options.demoBalances[0]?.minor ?? null : null,
  }
}

function TypeSelection({ options, draft, change }: { options: CreationOptions; draft: CreationDraft; change: (draft: CreationDraft) => void }) {
  return <fieldset className="creation-types">
    <legend>Choose an account type</legend>
    <p className="creation-muted">{draft.kind === 'demo' ? 'Each type uses virtual funds. No real deposit is required.' : 'Sample funding and leverage values are illustrative and require client approval.'}</p>
    <div className="creation-type-grid">{options.types.map((type) => {
      const selected = draft.typeId === type.id
      return <GlassPanel key={type.id} className={'creation-type-card glass-panel--raised' + (type.featured ? ' creation-featured' : '') + (selected ? ' creation-selected' : '')}>
        <label className="creation-type-label">
          <input type="radio" name="account-type" aria-label={type.title} value={type.id} checked={selected} onChange={() => change({
            ...draft, typeId: type.id, currency: type.currency,
            leverage: draft.kind === 'live' || !options.demoLeverages.includes(draft.leverage) ? type.maxLeverage : draft.leverage,
          })} />
          <span className="creation-type-top"><span className="creation-type-name">{type.title}</span>
            <span className="creation-radio" aria-hidden="true">{selected && <Check size={13} />}</span></span>
          <span className="creation-art"><img src={type.artwork} alt="" width="180" height="112" decoding="async" /></span>
          {type.featured && type.badgeLabel && <span className="creation-badge">{type.badgeLabel}</span>}
          <span className="creation-type-meta"><span>Sample minimum deposit</span><strong>{money(type.minimumLiveDeposit)}</strong></span>
          <span className="creation-type-meta"><span>Sample maximum leverage</span><strong>Up to {type.maxLeverage}</strong></span>
        </label>
      </GlassPanel>
    })}</div>
  </fieldset>
}

function EligibilityNote({ kind, eligibility, verificationStatus }: { kind: AccountKind; eligibility: CreationEligibility; verificationStatus?: VerificationStatus }) {
  if (kind === 'demo') return <p className="creation-note"><ShieldCheck size={18} aria-hidden="true" />Demo accounts use virtual funds only. Real deposits and withdrawals are unavailable.</p>
  const message = {
    eligible: 'Your simulated request will still require provisioning and approval.',
    verification_required: 'Verification is required before real account activation. You can submit a simulated request for review.',
    verification_pending: 'Verification is pending. Your simulated request can be recorded for review.',
    restricted: 'Live account requests are unavailable for this profile.',
  }[eligibility]
  const guidance = eligibility === 'verification_required' && (verificationStatus === 'rejected' || verificationStatus === 'additional_information')
    ? statusGuidance[verificationStatus] : message
  return <div className="creation-note"><CircleAlert size={18} aria-hidden="true" /><div>{guidance}
    {(eligibility === 'verification_required' || eligibility === 'verification_pending') &&
      <SiteLink href={destinations.kyc.path}> View KYC verification <ArrowRight size={13} aria-hidden="true" /></SiteLink>}
  </div></div>
}

function Configuration({ options, draft, change, errors }: {
  options: CreationOptions; draft: CreationDraft; change: (draft: CreationDraft) => void; errors: CreationErrors
}) {
  return <GlassPanel className="creation-config portal-panel" interactive={false}>
    <h2>Account configuration</h2>
    <div className="creation-fields">
      <label>Trading platform<select value={draft.platform} onChange={(event) => change({ ...draft, platform: event.target.value as CreationDraft['platform'] })}>
        {options.platforms.map((platform) => <option key={platform.id} value={platform.id} disabled={!platform.available}>
          {platform.id === 'MT5' ? 'MetaTrader 5' : 'Foxnance WebTrader'}{!platform.available ? ' · Planned' : ''}
        </option>)}
      </select>{errors.platform && <span className="creation-error">{errors.platform}</span>}</label>
      <label>Base currency<select value={draft.currency} onChange={() => {}}><option value="USD">USD · US Dollar</option></select>
        {errors.currency && <span className="creation-error">{errors.currency}</span>}</label>
      <label>{draft.kind === 'live' ? 'Requested leverage ceiling' : 'Leverage preference'}
        <select value={draft.leverage} onChange={(event) => change({ ...draft, leverage: event.target.value })}>
          {(draft.kind === 'live' ? [options.types.find((type) => type.id === draft.typeId)?.maxLeverage ?? ''] : options.demoLeverages)
            .map((value) => <option key={value} value={value}>Up to {value}</option>)}
        </select>{errors.leverage && <span className="creation-error">{errors.leverage}</span>}</label>
      {draft.kind === 'demo' && <label>Virtual starting balance
        <select value={draft.virtualBalanceMinor ?? ''} onChange={(event) => change({ ...draft, virtualBalanceMinor: Number(event.target.value) })}>
          {options.demoBalances.map((value) => <option key={value.minor} value={value.minor}>{money(value)}</option>)}
        </select>{errors.virtualBalanceMinor && <span className="creation-error">{errors.virtualBalanceMinor}</span>}</label>}
    </div>
    <p className="creation-muted">{draft.kind === 'demo'
      ? 'Virtual balances and leverage choices are provisional demonstration options.'
      : 'Platform and leverage requests remain subject to eligibility and future provisioning.'}</p>
  </GlassPanel>
}

function Review({ draft, options, eligibility, verificationStatus }: { draft: CreationDraft; options: CreationOptions; eligibility: CreationEligibility; verificationStatus?: VerificationStatus }) {
  const type = options.types.find((item) => item.id === draft.typeId)
  const fields = [
    ['Account category', kindLabel(draft.kind)], ['Account type', type?.title ?? 'Unavailable'],
    ['Platform', draft.platform === 'MT5' ? 'MetaTrader 5' : 'Foxnance WebTrader'],
    ['Base currency', draft.currency], ['Leverage preference', 'Up to ' + draft.leverage],
    draft.kind === 'live' ? ['Sample minimum deposit', type ? money(type.minimumLiveDeposit) : 'Unavailable'] :
      ['Virtual starting balance', money({ minor: draft.virtualBalanceMinor ?? 0, currency: draft.currency })],
  ]
  return <GlassPanel className="portal-panel creation-review" interactive={false}>
    <h2>Review your configuration</h2>
    <dl className="accounts-fields">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <EligibilityNote kind={draft.kind} eligibility={eligibility} verificationStatus={verificationStatus} />
  </GlassPanel>
}

function CreationFlow({ kind, options, eligibility, verificationStatus, service, userId }: {
  kind: AccountKind; options: CreationOptions; eligibility: CreationEligibility; verificationStatus?: VerificationStatus; service: AccountCreationService; userId: string
}) {
  const tilt = useCardTilt('.creation-type-card')
  const [draft, setDraft] = useState(() => defaultDraft(kind, options))
  const [step, setStep] = useState<Step>('configure')
  const [errors, setErrors] = useState<CreationErrors>({})
  const [result, setResult] = useState<AccountCreationResult | null>(null)
  const [pending, setPending] = useState(false)
  const requestKey = useRef('')
  const resultRef = useRef<AccountCreationResult | null>(null)
  const submitting = useRef(false)
  const controller = useRef<AbortController | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  useEffect(() => {
    function pop() {
      const next = history.state?.creationStep
      setStep(next === 'success' && resultRef.current ? 'success' : next === 'review' && requestKey.current ? 'review' : 'configure')
      setErrors({})
    }
    if (location.hash === '#review' || location.hash === '#confirmation') {
      history.replaceState(null, '', location.pathname + location.search)
    }
    window.addEventListener('popstate', pop)
    return () => { window.removeEventListener('popstate', pop); controller.current?.abort() }
  }, [])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    heading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [step])

  function change(next: CreationDraft) { setDraft(next); setErrors({}); requestKey.current = '' }
  function review(event: FormEvent) {
    event.preventDefault()
    const issues = service.validate(draft, eligibility, options)
    setErrors(issues)
    if (Object.keys(issues).length) return
    try { requestKey.current ||= crypto.randomUUID() } catch { setErrors({ request: 'A secure request reference could not be generated.' }); return }
    history.pushState({ creationStep: 'review' }, '', location.pathname + '#review')
    setStep('review')
  }
  function back() {
    if (history.state?.creationStep === 'review') history.back()
    else {
      history.replaceState(null, '', location.pathname)
      setStep('configure')
    }
  }
  async function confirm() {
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    setErrors({})
    const current = new AbortController()
    controller.current = current
    try {
      const created = await service.submit(userId, draft, requestKey.current, current.signal)
      if (current.signal.aborted) return
      resultRef.current = created
      setResult(created)
      history.replaceState({ creationStep: 'success' }, '', location.pathname + '#confirmation')
      setStep('success')
    } catch {
      if (!current.signal.aborted) setErrors({ request: 'The request could not be submitted. Your selections are saved here; please try again.' })
    } finally {
      submitting.current = false
      if (!current.signal.aborted) setPending(false)
    }
  }

  return <div className="creation-page" ref={tilt}>
    <header className="accounts-page-header">
      <nav className="accounts-breadcrumb" aria-label="Breadcrumb">
        <SiteLink href={destinations.overview.path}>Dashboard</SiteLink><span aria-hidden="true">/</span>
        <SiteLink href={destinations.accounts.path}>My Trading Accounts</SiteLink><span aria-hidden="true">/</span>
        <span aria-current="page">Open {kindLabel(kind)} Account</span>
      </nav>
      <h1 ref={heading} tabIndex={-1}>{step === 'review' ? 'Review account request' : step === 'success' ? 'Request confirmation' : 'Open Trading Account'}</h1>
      <p className="creation-muted">{step === 'configure' ? 'Choose your account and review the configuration before submitting.' : 'Your selections are used for this simulated workflow.'}</p>
    </header>
    {step === 'configure' && <>
      <nav className="creation-kind" aria-label="Account category">
        <SiteLink href={destinations.live.path} aria-current={kind === 'live' ? 'page' : undefined}>Live Account</SiteLink>
        <SiteLink href={destinations.demo.path} aria-current={kind === 'demo' ? 'page' : undefined}>Demo Account</SiteLink>
      </nav>
      <form className="creation-form" onSubmit={review}>
        <TypeSelection options={options} draft={draft} change={change} />
        <Configuration options={options} draft={draft} change={change} errors={errors} />
        <EligibilityNote kind={kind} eligibility={eligibility} verificationStatus={verificationStatus} />
        {Object.values(errors).length > 0 && <p className="creation-error" role="alert">{Object.values(errors).join(' ')}</p>}
        <div className="creation-buttons">
          <SiteLink className="accounts-secondary" href={destinations.accounts.path}>Cancel</SiteLink>
          <button type="submit" className="portal-primary" disabled={kind === 'live' && eligibility === 'restricted'}>Review request <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </form>
    </>}
    {step === 'review' && <>
      <Review draft={draft} options={options} eligibility={eligibility} verificationStatus={verificationStatus} />
      {errors.request && <p role="alert" className="creation-error">{errors.request}</p>}
      <div className="creation-buttons">
        <button className="accounts-secondary" type="button" onClick={back} disabled={pending}><ArrowLeft size={16} aria-hidden="true" />Back</button>
        <SiteLink className="accounts-secondary" href={destinations.accounts.path}>Cancel</SiteLink>
        <button className="portal-primary" type="button" onClick={() => void confirm()} disabled={pending}>
          {pending ? <><LoaderCircle className="creation-spinner" size={16} aria-hidden="true" />Submitting…</> : <>Confirm {kind === 'live' ? 'request' : 'demo account'} <Check size={16} aria-hidden="true" /></>}
        </button>
      </div>
      {pending && <span className="portal-sr" role="status">Submitting account request</span>}
    </>}
    {step === 'success' && result && <GlassPanel className="portal-panel creation-success" interactive={false}>
      <CheckCircle2 size={34} aria-hidden="true" />
      <h2>{kind === 'live' ? 'Simulated live request submitted' : 'Frontend demo account created'}</h2>
      <p>{kind === 'live' ? 'Your request is pending review. Real account provisioning is not connected. No funds have been deposited.'
        : 'Your demonstration account uses virtual funds only. No real trading connection has been created.'}</p>
      <p className="creation-muted">Request status · {result.request.status}</p>
      <div className="creation-buttons">
        <SiteLink className="portal-primary" href={destinations.accounts.path + (kind === 'demo' ? '?kind=demo' : '')}>View My Trading Accounts</SiteLink>
        {result.accountId && <SiteLink className="accounts-secondary" href={destinations.accounts.path + '/' + encodeURIComponent(result.accountId)}>View Account Details</SiteLink>}
        {kind === 'live' && eligibility !== 'eligible' && eligibility !== 'restricted' && <SiteLink className="accounts-secondary" href={destinations.kyc.path}>Complete Verification</SiteLink>}
        <SiteLink className="accounts-secondary" href={destinations.overview.path}>Return to Dashboard</SiteLink>
      </div>
    </GlassPanel>}
  </div>
}

export default function AccountCreationPage({ kind, session, services }: {
  kind: AccountKind; session: PortalSession; services: PortalServices
}) {
  const service = services.accounts.creation
  const verificationRevision = useVerificationRevision()
  const load = useCallback(async (signal: AbortSignal) => {
    const [options, eligibility, verification] = await Promise.all([service.options(signal), service.eligibility(session.user.id, signal),
      kind === 'live' ? services.verification.eligibility(session.user.id, signal) : Promise.resolve(undefined)])
    return { options, eligibility, verificationStatus: verification?.verificationStatus }
  }, [service, services.verification, session.user.id, kind])
  const { state, retry } = usePortalResource(load, verificationRevision)
  if (state.status !== 'success') return <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={state.status} retry={retry} /></GlassPanel>
  if (!state.data.options.types.length) return <GlassPanel className="portal-panel" interactive={false}><h1>Account options unavailable</h1>
    <button type="button" className="accounts-secondary" onClick={retry}>Try again</button></GlassPanel>
  return <CreationFlow key={kind} kind={kind} options={state.data.options} eligibility={state.data.eligibility} verificationStatus={state.data.verificationStatus} service={service} userId={session.user.id} />
}
