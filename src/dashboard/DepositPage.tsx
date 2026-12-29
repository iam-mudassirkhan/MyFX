import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert, Clock3, Copy, CreditCard, Landmark, Wallet, WalletCards } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { visit } from '../routing'
import { useCardTilt } from '../hooks/useCardTilt'
import { destinations } from './navigation'
import { money, transactionDate } from './format'
import { ResourceStatus } from './ResourceStatus'
import { FinancialSummary } from './FinancialSummary'
import { usePortalResource } from './usePortalResource'
import { useFundingRevision } from './useAccountRevision'
import { transactionLabels } from './depositConfig'
import { initialDepositDraft, readDepositDraft, saveDepositDraft } from './depositDraftStorage'
import { creationOptions } from './creationConfig'
import type { DepositAmounts, DepositDraft, DepositEligibility, DepositOptions, DepositRequest, DepositService, PaymentMethodId } from './financialDomain'
import type { PortalServices } from './domain'
import './deposit.css'

const methodIcons = { bank: Landmark, card: CreditCard, wallet: Wallet, digital: WalletCards }
const detailPath = (id: string) => destinations.deposit.path + '/' + encodeURIComponent(id)
function Breadcrumb() {
  return <nav className="accounts-breadcrumb" aria-label="Breadcrumb"><SiteLink href={destinations.overview.path}>Dashboard</SiteLink><span>/</span>
    <span>Funds</span><span>/</span><span aria-current="page">Deposit Funds</span></nav>
}
function Summary({ draft, options, accounts, quote }: {
  draft: DepositDraft; options: DepositOptions; accounts: readonly DepositEligibility[]; quote: DepositService['quote']
}) {
  const account = accounts.find((a) => a.account.id === draft.accountId)?.account
  const method = options.methods.find((m) => m.id === draft.methodId)
  let amounts: DepositAmounts | null = null
  try { amounts = quote(draft, options) } catch { /* Amount is not ready yet. */ }
  const rows: [string, string][] = [['Trading account', account?.reference ?? 'Select an account'], ['Payment method', method?.label ?? 'Select a method'],
        ['Currency', account?.balance.currency ?? 'USD'], ['Requested amount', amounts ? money(amounts.requested) : '—'],
        ['Provider fee', amounts?.providerFee ? money(amounts.providerFee) : 'Not configured'],
        ['Brokerage fee', amounts?.brokerageFee ? money(amounts.brokerageFee) : 'Not configured'],
        ['Total payable', amounts?.payable ? money(amounts.payable) : 'Not configured'],
        ['Expected credit', amounts?.credited ? money(amounts.credited) : 'Not configured']]
  return <FinancialSummary title="Deposit summary" rows={rows}
    note="Fees and credited amounts depend on future confirmation. No payment will be collected." />
}
function MethodSelection({ options, draft, change }: { options: DepositOptions; draft: DepositDraft; change: (draft: DepositDraft) => void }) {
  const tilt = useCardTilt('.deposit-method')
  return <fieldset className="deposit-methods"><legend>Payment method</legend>
    <div className="deposit-method-grid" ref={tilt}>{options.methods.map((method) => {
      const Icon = methodIcons[method.id]
      return <GlassPanel key={method.id} className={'deposit-method glass-panel--raised' + (draft.methodId === method.id ? ' deposit-selected' : '')}>
        <label><input type="radio" name="payment-method" value={method.id} checked={draft.methodId === method.id} disabled={!method.available}
          onChange={() => change({ ...draft, methodId: method.id as PaymentMethodId })} />
          <Icon size={24} aria-hidden="true" /><strong>{method.label}</strong><span>{method.description}</span>
        </label>
      </GlassPanel>
    })}</div>
  </fieldset>
}
function DepositFlow({ owner, service, options, accounts }: {
  owner: string; service: DepositService; options: DepositOptions; accounts: readonly DepositEligibility[]
}) {
  const requestedId = new URLSearchParams(location.search).get('accountId')
  const eligible = accounts.filter((a) => a.state === 'eligible')
  const [saved] = useState(() => readDepositDraft(owner))
  const restored = saved && (!requestedId || saved.draft.accountId === requestedId) ? saved : null
  const [draft, setDraft] = useState<DepositDraft>(() => restored?.draft ?? initialDepositDraft(
    requestedId ? eligible.find((a) => a.account.id === requestedId)?.account.id ?? '' : eligible[0]?.account.id ?? ''))
  const [review, setReview] = useState(() => !!restored && location.hash === '#review')
  const [error, setError] = useState('')
  const [ack, setAck] = useState(false)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const key = useRef(restored?.key ?? '')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    function pop() { setReview(location.hash === '#review' && !!key.current); setError(''); setAck(false) }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
  useEffect(() => { if (review) { heading.current?.focus(); window.scrollTo({ top: 0, behavior: 'instant' }) } }, [review])
  function change(next: DepositDraft) {
    setDraft(next); setError(''); setAck(false); key.current = ''; saveDepositDraft(owner, null)
  }
  function check() {
    if (!eligible.some((a) => a.account.id === draft.accountId)) throw new Error('Select an eligible live account.')
    service.quote(draft, options)
  }
  function toReview(event: FormEvent) {
    event.preventDefault()
    try {
      check()
      key.current ||= crypto.randomUUID()
      saveDepositDraft(owner, { draft, key: key.current })
      history.pushState(null, '', location.pathname + location.search + '#review')
      setError(''); setReview(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to review this request.') }
  }
  function back() {
    if (location.hash === '#review') history.back()
    else setReview(false)
  }
  async function confirm() {
    if (lock.current || !ack) return
    try { check() } catch (e) { setError(e instanceof Error ? e.message : 'Invalid request.'); return }
    lock.current = true; setBusy(true); setError('')
    try {
      key.current ||= crypto.randomUUID()
      saveDepositDraft(owner, { draft, key: key.current })
      const result = await service.submit(owner, draft, key.current, new AbortController().signal)
      saveDepositDraft(owner, null)
      visit(new URL(detailPath(result.id), location.origin))
    } catch { setError('The request could not be submitted. Your selections are retained. Please retry.') }
    finally { lock.current = false; setBusy(false) }
  }
  const invalidPreselection = requestedId && !eligible.some((a) => a.account.id === requestedId)
  return <div className="deposit-page">
    <Breadcrumb />
    <header className="deposit-header"><div><p className="deposit-eyebrow"><Wallet size={15} /> Funds management</p>
      <h1>{review ? 'Review deposit request' : 'Deposit Funds'}</h1>
      <p>Configure and review a simulated deposit for an eligible live account.</p></div>
      </header>
    <div className={'deposit-layout' + (review ? ' deposit-layout--review' : '')}>
      {review ? <GlassPanel className="portal-panel deposit-config" interactive={false}>
        <h2 ref={heading} tabIndex={-1}>Confirm your request</h2>
        <p className="deposit-muted">Review the account, method and amount in the summary before submitting.</p>
        <label className="deposit-ack"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
          I understand this is a simulated request and no real payment will be processed.</label>
        {error && <p role="alert" className="creation-error">{error}</p>}
        <div className="deposit-actions"><button className="accounts-secondary" onClick={back} disabled={busy}><ArrowLeft size={16} />Back</button>
          <SiteLink className="accounts-secondary" href={destinations.overview.path} onClick={() => saveDepositDraft(owner, null)}>Cancel</SiteLink>
          <button className="portal-primary" disabled={busy || !ack} onClick={() => void confirm()}>{busy ? 'Submitting…' : 'Confirm Deposit Request'} <ArrowRight size={16} /></button></div>
      </GlassPanel> : <form className="deposit-form" onSubmit={toReview}>
        <GlassPanel className="portal-panel deposit-config" interactive={false}>
          <h2>Deposit details</h2>
          {invalidPreselection && <p className="deposit-warning" role="status"><CircleAlert size={17} /> The requested account is unavailable for funding.</p>}
          <label className="deposit-field">Trading account<select value={draft.accountId} onChange={(e) => change({ ...draft, accountId: e.target.value })}>
            <option value="">Select an eligible account</option>{accounts.map(({ account, state }) =>
              <option key={account.id} value={account.id} disabled={state !== 'eligible'}>{account.reference} · {account.name} · {state === 'eligible' ? money(account.balance) : state.replaceAll('_', ' ')}</option>)}
          </select></label>
          {draft.accountId && eligible.find((a) => a.account.id === draft.accountId) && (() => {
            const a = eligible.find((item) => item.account.id === draft.accountId)!.account
            const type = creationOptions.types.find((t) => t.title === a.name)
            return <p className="deposit-muted">{a.name} · {a.platform} · {a.balance.currency} · {a.status} · Balance {money(a.balance)}
              {type && ' · Account minimum ' + money(type.minimumLiveDeposit)}</p>
          })()}
          {!eligible.length && <p className="deposit-warning" role="status"><CircleAlert size={17} /> No eligible live accounts are available.
            <SiteLink href={destinations.kyc.path}>Check verification</SiteLink></p>}
          {accounts.some((a) => a.state !== 'eligible') && <details className="deposit-unavailable"><summary>Unavailable accounts</summary>
            <ul>{accounts.filter((a) => a.state !== 'eligible').map(({ account, reason }) => <li key={account.id}>{account.reference} · {reason}</li>)}</ul>
          </details>}
          <MethodSelection options={options} draft={draft} change={change} />
          <label className="deposit-field">Deposit amount (USD)<input inputMode="decimal" autoComplete="off" placeholder="0.00" value={draft.amount}
            onChange={(e) => change({ ...draft, amount: e.target.value })} /></label>
          <div className="deposit-actions">{options.quickAmounts.map((minor) => <button key={minor} type="button" className="accounts-secondary"
            onClick={() => change({ ...draft, amount: (BigInt(minor) / 100n).toString() + '.' + (BigInt(minor) % 100n).toString().padStart(2, '0') })}>{money({ minor, currency: 'USD' })}</button>)}</div>
          <p className="deposit-muted">Provisional demo limits {money({ minor: options.minimum, currency: 'USD' })} – {money({ minor: options.maximum, currency: 'USD' })}. USD only.</p>
          {error && <p role="alert" className="creation-error">{error}</p>}
          <button className="portal-primary" type="submit" disabled={!eligible.length}>Continue to Review <ArrowRight size={16} /></button>
        </GlassPanel>
      </form>}
      <Summary draft={draft} options={options} accounts={accounts} quote={service.quote} />
    </div>
    <SiteLink className="accounts-back" href={destinations.overview.path}><ArrowLeft size={16} />Back to dashboard</SiteLink>
  </div>
}
export function DepositStatus({ request, accountReference, options }: { request: DepositRequest; accountReference: string; options: DepositOptions }) {
  const [copy, setCopy] = useState('')
  const method = options.methods.find((m) => m.id === request.methodId)
  const StatusIcon = request.status === 'completed' ? CheckCircle2 : request.status === 'pending' || request.status === 'processing' ? Clock3 : CircleAlert
  async function copyId() {
    try { await navigator.clipboard.writeText(request.id); setCopy('Reference copied.') }
    catch { setCopy('Could not copy. Select the reference manually.') }
  }
  return <div className="deposit-page"><Breadcrumb />
    <header className="deposit-header"><div><p className="deposit-eyebrow"><Wallet size={15} /> Funds management</p><h1>Deposit details</h1></div>
      </header>
    <GlassPanel className="portal-panel deposit-config" interactive={false}>
      <div className="deposit-heading" role="status"><StatusIcon size={22} /><h2>{transactionLabels[request.status]}</h2></div>
      <p className="deposit-muted">{request.status === 'pending' || request.status === 'processing'
        ? 'Your simulated deposit request is awaiting confirmation. No real payment has been processed.'
        : request.status === 'completed' ? 'Only simulated account funds have been credited.' : 'No funds were credited for this request.'}</p>
      <dl className="accounts-fields">{[['Reference', request.id], ['Trading account', accountReference], ['Payment method', method?.label ?? 'Unavailable'],
        ['Requested amount', money(request.amounts.requested)], ['Currency', request.amounts.requested.currency],
        ['Submitted', transactionDate(request.createdAt)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <button className="accounts-secondary" onClick={() => void copyId()}><Copy size={16} />Copy reference</button><span role="status">{copy}</span>
      <div className="deposit-actions"><SiteLink className="portal-primary" href={destinations.overview.path}>Return to Dashboard</SiteLink>
        <SiteLink className="accounts-secondary" href={destinations.accounts.path + '/' + encodeURIComponent(request.accountId)}>View Trading Account</SiteLink>
        <SiteLink className="accounts-secondary" href={destinations.transactions.path + '?accountId=' + encodeURIComponent(request.accountId)}>View Transactions</SiteLink></div>
    </GlassPanel>
  </div>
}
export default function DepositPage({ userId, services, reference }: { userId: string; services: PortalServices; reference?: string }) {
  const service = services.deposits
  const revision = useFundingRevision()
  const load = useCallback(async (signal: AbortSignal) => {
    const [options, accounts, request] = await Promise.all([service.options(signal), service.accounts(userId, signal),
      reference ? service.detail(userId, reference, signal) : Promise.resolve(null)])
    return { options, accounts, request }
  }, [service, userId, reference])
  const { state, retry } = usePortalResource(load, revision, true)
  if (state.status !== 'success') return <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={state.status} retry={retry} /></GlassPanel>
  if (reference) return state.data.request ? <DepositStatus key={reference} request={state.data.request} options={state.data.options}
    accountReference={state.data.accounts.find((a) => a.account.id === state.data.request?.accountId)?.account.reference ?? 'Unavailable'} />
    : <GlassPanel className="portal-panel" interactive={false}><h1>Deposit not found</h1><p>This request is unavailable for your profile.</p>
      <SiteLink className="accounts-secondary" href={destinations.deposit.path}>Back to Deposit Funds</SiteLink></GlassPanel>
  return <DepositFlow key={location.search} owner={userId} service={service} options={state.data.options} accounts={state.data.accounts} />
}
