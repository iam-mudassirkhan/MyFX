import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, FileText, LockKeyhole, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Modal } from '../components/ui/Modal'
import { SiteLink } from '../components/ui/SiteLink'
import { useCardTilt } from '../hooks/useCardTilt'
import { destinations } from './navigation'
import { ResourceStatus } from './ResourceStatus'
import { usePortalResource } from './usePortalResource'
import { defaultVerificationDraft, statusLabels, stepLabels, steps, validateVerification } from './kycConfig'
import { statusGuidance, statusIcons } from './kycPresentation'
import { kycStorePrefix } from './mockVerification'
import type { DocumentCategory, SampleDocument, VerificationDraft, VerificationProfile, VerificationRecord, VerificationRequirements, VerificationService, VerificationStep } from './kycDomain'
import './verification.css'

function currentStep(): VerificationStep | null {
  return steps.find((step) => location.hash === '#verify-' + step) ?? null
}
function go(step: VerificationStep | null) {
  history.pushState(null, '', location.pathname + location.search + (step ? '#verify-' + step : ''))
  window.dispatchEvent(new PopStateEvent('popstate'))
}
function ProfileFields({ profile }: { profile?: VerificationProfile }) {
  const fields = profile ? [['First name', profile.firstName], ['Last name', profile.lastName], ['Date of birth', profile.birthDate],
    ['Country of residence', profile.residence], ['Nationality', profile.nationality], ['Address', profile.address],
    ['City', profile.city], ['Postal code', profile.postalCode]] : []
  return <dl className="accounts-fields verification-fields">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}
function SamplePreview({ sample, close }: { sample: SampleDocument; close: () => void }) {
  return <Modal onClose={close} className="verification-modal">
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Sample document preview</h2>
    <div className="verification-sample"><FileText size={42} aria-hidden="true" /><strong>SAMPLE — DEMO ONLY</strong>
      <span>{sample.category.replaceAll('_', ' ')} · {sample.side} · {sample.sampleId}</span></div>
    <button type="button" className="accounts-secondary" onClick={close}>Close preview</button>
  </Modal>
}
function SampleSlot({ category, side, sample, change }: {
  category: DocumentCategory; side: SampleDocument['side']; sample: SampleDocument | null
  change: (sample: SampleDocument | null) => void
}) {
  const [preview, setPreview] = useState(false)
  return <GlassPanel className="verification-slot" interactive={false}>
    <div className="verification-slot-title"><FileText size={20} aria-hidden="true" /><strong>{side === 'single' ? 'Sample document' : side + ' side'}</strong></div>
    {sample ? <>
      <p className="verification-muted">SAMPLE — DEMO ONLY · {sample.sampleId}</p>
      <div className="verification-actions">
        <button type="button" className="accounts-secondary" onClick={() => setPreview(true)}>Preview</button>
        <button type="button" className="accounts-secondary" onClick={() => change({ ...sample, sampleId: sample.sampleId === 'sample-a' ? 'sample-b' : 'sample-a' })}><RefreshCw size={14} />Replace sample</button>
        <button type="button" className="accounts-secondary" onClick={() => change(null)}><Trash2 size={14} />Remove</button>
      </div>
    </> : <div className="verification-actions">{(['sample-a', 'sample-b'] as const).map((sampleId) =>
      <button type="button" className="accounts-secondary" key={sampleId} onClick={() => change({ category, side, sampleId })}>Select {sampleId}</button>)}</div>}
    {preview && sample && <SamplePreview sample={sample} close={() => setPreview(false)} />}
  </GlassPanel>
}
function DocumentStep({ kind, draft, requirements, change }: {
  kind: 'identity' | 'address'; draft: VerificationDraft; requirements: VerificationRequirements; change: (draft: VerificationDraft) => void
}) {
  const identity = kind === 'identity'
  const types = identity ? requirements.identityTypes : requirements.addressTypes
  const category = identity ? draft.identity : draft.address
  const sides: SampleDocument['side'][] = identity && requirements.identityTypes.find((t) => t.id === category)?.sides ? ['front', 'back'] : ['single']
  return <>
    <p className="verification-muted">Choose a fictional sample. Real files cannot be uploaded. These categories are provisional demo options.</p>
    <label className="verification-field">{identity ? 'Identity document type' : 'Proof of address type'}
      <select value={category} onChange={(e) => change(identity
        ? { ...draft, identity: e.target.value as DocumentCategory, identitySamples: [] }
        : { ...draft, address: e.target.value as DocumentCategory, addressSample: null })}>
        {types.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
      </select>
    </label>
    <p className="verification-muted">{types.find((type) => type.id === category)?.description}</p>
    <div className="verification-slots">{sides.map((side) => <SampleSlot key={side} category={category} side={side}
      sample={identity ? draft.identitySamples.find((s) => s.side === side && s.category === category) ?? null : draft.addressSample}
      change={(sample) => change(identity ? { ...draft, identitySamples: [...draft.identitySamples.filter((s) => s.side !== side), ...(sample ? [sample] : [])] }
        : { ...draft, addressSample: sample })} />)}</div>
  </>
}
function ReviewSummary({ draft, requirements, edit }: { draft: VerificationDraft; requirements: VerificationRequirements; edit: (step: VerificationStep) => void }) {
  const profile = requirements.profiles.find((p) => p.id === draft.profileId)
  return <div className="verification-review">
    <div className="verification-section-heading"><h3>Fictional personal information</h3><button type="button" onClick={() => edit('personal')}>Edit</button></div>
    <ProfileFields profile={profile} />
    <div className="verification-section-heading"><h3>Identity documents</h3><button type="button" onClick={() => edit('identity')}>Edit</button></div>
    <p>{requirements.identityTypes.find((t) => t.id === draft.identity)?.label} · {draft.identitySamples.map((s) => s.side + ' ' + s.sampleId).join(', ')}</p>
    <div className="verification-section-heading"><h3>Proof of address</h3><button type="button" onClick={() => edit('address')}>Edit</button></div>
    <p>{requirements.addressTypes.find((t) => t.id === draft.address)?.label} · {draft.addressSample?.sampleId}</p>
    <p className="verification-notice"><LockKeyhole size={17} aria-hidden="true" /> All information and documents are fictional demo selections.</p>
  </div>
}
function Workflow({ initial, requirements, service, userId }: {
  initial: VerificationRecord; requirements: VerificationRequirements; service: VerificationService; userId: string
}) {
  const [record, setRecord] = useState(initial)
  const [draft, setDraft] = useState<VerificationDraft>(() => initial.draft ?? initial.requests.at(-1)?.draft ?? defaultVerificationDraft())
  const [step, setStep] = useState<VerificationStep | null>(() => currentStep())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [ack, setAck] = useState(false)
  const [editing, setEditing] = useState(initial.status === 'additional_information' || initial.status === 'rejected')
  const busyRef = useRef(false)
  const requestKey = useRef('')
  const heading = useRef<HTMLHeadingElement>(null)
  const canEdit = !['pending_review', 'approved', 'restricted'].includes(record.status)
  const tilt = useCardTilt('.verification-interactive')
  useEffect(() => {
    function pop() { setStep(currentStep()); setError('') }
    function storage(event: StorageEvent) {
      if (event.key !== null && !event.key.startsWith(kycStorePrefix)) return
      void service.current(userId, new AbortController().signal).then((updated) => {
        setRecord(updated)
        if (updated.draft) setDraft(updated.draft)
      }, () => setError('Verification status could not be refreshed.'))
    }
    window.addEventListener('popstate', pop)
    window.addEventListener('storage', storage)
    return () => { window.removeEventListener('popstate', pop); window.removeEventListener('storage', storage) }
  }, [service, userId])
  useEffect(() => {
    if (step) {
      heading.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [step])
  function change(next: VerificationDraft) { setDraft(next); setError(''); requestKey.current = ''; setAck(false) }
  async function save(next: VerificationStep | null, validate: boolean) {
    if (busyRef.current || !canEdit) return
    if (validate && step) {
      const errors = validateVerification(draft, step, requirements)
      if (errors.length) { setError(errors.join(' ')); return }
    }
    busyRef.current = true; setBusy(true); setError('')
    try {
      const updated = { ...draft, step: next ?? draft.step }
      const saved = await service.saveDraft(userId, updated, new AbortController().signal)
      setRecord(saved); setDraft(updated); go(next); setConfirmed(false)
      if (next === 'review' || next === null) setEditing(false)
    } catch { setError('Your demo draft could not be saved. Please try again.') }
    finally { busyRef.current = false; setBusy(false) }
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busyRef.current || !canEdit) return
    if (step !== 'review') {
      if (editing && !validateVerification(draft, 'review', requirements).length) { await save('review', true); return }
      await save(steps[steps.indexOf(step ?? 'personal') + 1] ?? 'review', true); return
    }
    const errors = validateVerification(draft, 'review', requirements)
    if (errors.length || !ack) { setError(errors.join(' ') || 'Acknowledge the demo submission to continue.'); return }
    busyRef.current = true; setBusy(true); setError('')
    try {
      requestKey.current ||= crypto.randomUUID()
      await service.submit(userId, { ...draft, step: 'review' }, requestKey.current, new AbortController().signal)
      const updated = await service.current(userId, new AbortController().signal)
      setRecord(updated); setConfirmed(true); go(null)
    } catch { setError('Submission could not be completed. Your selections are retained. Please retry.') }
    finally { busyRef.current = false; setBusy(false) }
  }
  const Icon = statusIcons[record.status]
  const feedback = record.requests.at(-1)?.history.at(-1)
  const visibleStep = canEdit ? step : null
  return <div className="verification-page" ref={tilt}>
    <nav className="accounts-breadcrumb" aria-label="Breadcrumb"><SiteLink href={destinations.overview.path}>Dashboard</SiteLink><span>/</span><span aria-current="page">Identity Verification</span></nav>
    <header className="verification-header"><div><p className="verification-eyebrow"><ShieldCheck size={16} /> Client security</p>
      <h1>Identity Verification</h1><p>Manage your simulated verification steps and review status.</p></div>
      <span className="verification-demo-label"><LockKeyhole size={15} /> Demo only</span>
    </header>
    {confirmed && <p className="verification-notice" role="status"><CheckCircle2 size={19} />Your demo verification request has been submitted and is pending simulated review. No real identity verification has been performed.</p>}
    {!visibleStep ? <>
      <GlassPanel className="verification-status" interactive={false}>
        <div className="verification-status-icon"><Icon size={27} aria-hidden="true" /></div>
        <div><p className="verification-eyebrow">Current status</p><h2>{statusLabels[record.status]}</h2><p>{statusGuidance[record.status]}</p></div>
        {canEdit && <button type="button" className="portal-primary" disabled={busy} onClick={() => void save(
          record.status === 'additional_information' || record.status === 'rejected' ? feedback?.affectedStep ?? 'personal' : draft.step, false)}>
          {record.status === 'not_started' ? 'Start verification' : record.status === 'in_progress' ? 'Resume verification' : 'Correct and resubmit'} <ArrowRight size={16} />
        </button>}
      </GlassPanel>
      {(record.status === 'rejected' || record.status === 'additional_information') && feedback && <GlassPanel className="portal-panel verification-feedback" interactive={false}>
        <h2>Review feedback</h2><p>{feedback.reason}</p><p>Step to correct · {stepLabels[feedback.affectedStep ?? 'personal']}</p>
      </GlassPanel>}
      <GlassPanel className="portal-panel verification-progress" interactive={false}>
        <h2>Verification progress</h2>
        <ol className="verification-step-list">{steps.map((s, index) => {
          const done = ['pending_review', 'approved', 'rejected', 'additional_information'].includes(record.status) ||
            (record.status === 'in_progress' && steps.indexOf(draft.step) > index)
          return <li key={s}><span className={done ? 'verification-done' : ''}>{done ? <Check size={16} /> : index + 1}</span>
            <div><strong>{stepLabels[s]}</strong><small>{done ? 'Completed' : record.status === 'in_progress' && draft.step === s ? 'Current step' : 'Pending'}</small></div></li>
        })}</ol>
      </GlassPanel>
      <div className="verification-info-grid">
        <GlassPanel className="portal-panel verification-interactive glass-panel--raised"><ShieldCheck size={23} /><h2>Requirements</h2>
          <p>Complete the fictional profile and select sample identity and address documents. Requirements are provisional for this demonstration.</p></GlassPanel>
        <GlassPanel className="portal-panel verification-interactive glass-panel--raised"><LockKeyhole size={23} /><h2>Privacy and security</h2>
          <p>Only predefined sample selections are used. Do not enter or upload real personal information. No real compliance review takes place.</p></GlassPanel>
      </div>
      {record.requests.length > 0 && <GlassPanel className="portal-panel verification-history" interactive={false}>
        <h2>Submission history</h2>{record.requests.slice().reverse().map((r) => <div key={r.id}>
          <strong>{r.id}</strong><span>{statusLabels[r.status]} · <time dateTime={r.submittedAt}>{new Date(r.submittedAt).toLocaleString('en-US', { timeZone: 'UTC' })} UTC</time></span>
        </div>)}
      </GlassPanel>}
    </> : <GlassPanel className="portal-panel verification-workflow" interactive={false}>
      <ol className="verification-stepper" aria-label="Verification steps">{steps.map((s, index) => {
        const done = index < steps.indexOf(visibleStep) && !validateVerification(draft, s, requirements).length
        return <li key={s} aria-current={step === s ? 'step' : undefined}>
          <span className={done ? 'verification-done' : ''}>{done ? <><Check size={15} aria-hidden="true" /><span className="portal-sr">Completed</span></> : index + 1}</span>{stepLabels[s]}</li>
      })}</ol>
      <form onSubmit={(e) => void submit(e)}>
        <h2 ref={heading} tabIndex={-1}>{stepLabels[visibleStep]}</h2>
        {visibleStep === 'personal' && <>
          <p className="verification-muted">Use the predefined fictional profile. Real personal information is never requested.</p>
          <label className="verification-field">Demo profile<select value={draft.profileId} onChange={(e) => change({ ...draft, profileId: e.target.value })}>
            <option value="">Select fictional profile</option>{requirements.profiles.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName} · Fictional</option>)}
          </select></label>
          <ProfileFields profile={requirements.profiles.find((p) => p.id === draft.profileId)} />
        </>}
        {(visibleStep === 'identity' || visibleStep === 'address') && <DocumentStep kind={visibleStep} draft={draft} requirements={requirements} change={change} />}
        {visibleStep === 'review' && <>
          <ReviewSummary draft={draft} requirements={requirements} edit={(s) => { setEditing(true); void save(s, false) }} />
          <label className="verification-ack"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />I understand this is a simulated frontend demonstration.</label>
        </>}
        {error && <p className="creation-error" role="alert">{error}</p>}
        <div className="verification-actions">
          {visibleStep !== 'personal' && <button type="button" className="accounts-secondary" disabled={busy}
            onClick={() => void save(steps[steps.indexOf(visibleStep) - 1], false)}><ArrowLeft size={15} />Back</button>}
          <button type="button" className="accounts-secondary" disabled={busy} onClick={() => void save(null, false)}>Save and exit</button>
          <button type="submit" className="portal-primary" disabled={busy}>{busy ? 'Saving…' : visibleStep === 'review' ? 'Submit demo request' : 'Continue'} <ArrowRight size={15} /></button>
        </div>
      </form>
    </GlassPanel>}
    {!visibleStep && error && <p role="alert" className="creation-error">{error}</p>}
    <SiteLink className="accounts-back" href={destinations.overview.path}><ArrowLeft size={16} />Back to Dashboard</SiteLink>
  </div>
}
export default function VerificationPage({ userId, service }: { userId: string; service: VerificationService }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [record, requirements] = await Promise.all([service.current(userId, signal), service.requirements(signal)])
    return { record, requirements }
  }, [service, userId])
  const { state, retry } = usePortalResource(load)
  if (state.status !== 'success') return <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={state.status} retry={retry} /></GlassPanel>
  return <Workflow initial={state.data.record} requirements={state.data.requirements} service={service} userId={userId} />
}
