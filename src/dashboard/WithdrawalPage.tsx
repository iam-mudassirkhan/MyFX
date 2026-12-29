import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpFromLine, CircleAlert, Landmark, ShieldCheck, Wallet, WalletCards } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { visit } from '../routing'
import { useCardTilt } from '../hooks/useCardTilt'
import { destinations } from './navigation'
import { money } from './format'
import { ResourceStatus } from './ResourceStatus'
import { usePortalResource } from './usePortalResource'
import { useFinancialRevision, useFundingRevision } from './useAccountRevision'
import { maximumWithdrawal, withdrawalLimits } from './withdrawalConfig'
import { readWithdrawalDraft, saveWithdrawalDraft } from './withdrawalDraftStorage'
import { WithdrawalSummary } from './WithdrawalSummary'
import { WithdrawalDetails } from './WithdrawalDetails'
import type { WithdrawalAmounts, WithdrawalDraft, WithdrawalEligibility, WithdrawalMethodId, WithdrawalOptions, WithdrawalService } from './withdrawalDomain'
import './deposit.css'
import './withdrawal.css'

const icons = { bank: Landmark, digital: WalletCards, wallet: Wallet }
const moneyMinor = (minor: number) => money({ minor, currency: 'USD' })

function MethodSelection({ options, method, change }: {
  options: WithdrawalOptions; method: WithdrawalMethodId; change: (id: WithdrawalMethodId) => void
}) {
  const tilt = useCardTilt('.deposit-method')
  return <fieldset className="withdrawal-methods">
    <legend>Withdrawal method</legend>
    <div ref={tilt} className="withdrawal-method-list">{options.methods.map((item) => {
      const Icon = icons[item.id]
      return <GlassPanel key={item.id} className={'deposit-method glass-panel--raised' + (item.id === method ? ' deposit-selected' : '')}>
        <label>
          <Icon size={21} aria-hidden="true" /><span><strong>{item.label}</strong><small>{item.description}</small></span>
          <input type="radio" name="withdrawal-method" checked={item.id === method} disabled={!item.available} onChange={() => change(item.id)} />
        </label>
      </GlassPanel>
    })}</div>
  </fieldset>
}

function WithdrawalFlow({ owner, options, initialAccounts, service }: {
  owner: string; options: WithdrawalOptions; initialAccounts: readonly WithdrawalEligibility[]; service: WithdrawalService
}) {
  const requestedId = new URLSearchParams(location.search).get('accountId')
  const [restored] = useState(() => {
    if (location.hash !== '#review') return null
    const saved = readWithdrawalDraft(owner)
    return saved && (!requestedId || requestedId === saved.draft.accountId) ? saved : null
  })
  const [accounts, setAccounts] = useState(initialAccounts)
  const [draft, setDraft] = useState<WithdrawalDraft>(() => restored?.draft ?? ({
    accountId: requestedId !== null ? (initialAccounts.some((a) => a.account.id === requestedId) ? requestedId : '')
      : (initialAccounts.find((a) => a.state === 'eligible') ?? initialAccounts.find((a) => a.account.kind === 'live'))?.account.id ?? '',
    methodId: 'bank', destinationId: '', amount: '',
  }))
  const [review, setReview] = useState(!!restored && location.hash === '#review')
  const [ack, setAck] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef(restored?.key ?? '')
  const inFlight = useRef(false)
  const reviewTitle = useRef<HTMLHeadingElement>(null)
  const revision = useFundingRevision()
  const initialRevision = useRef(revision)
  useEffect(() => {
    if (revision === initialRevision.current) return
    const controller = new AbortController()
    void service.accounts(owner, controller.signal).then((items) => {
      if (!controller.signal.aborted) setAccounts(items)
    }).catch(() => { /* Final submission refreshes and validates again. */ })
    return () => controller.abort()
  }, [owner, revision, service])
  useEffect(() => {
    function pop() {
      setReview(location.hash === '#review' && !!key.current)
      setAck(false)
      setError('')
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
  useEffect(() => { if (review) reviewTitle.current?.focus() }, [review])

  const selected = accounts.find((item) => item.account.id === draft.accountId)
  const method = options.methods.find((item) => item.id === draft.methodId)
  const destinationChoices = options.destinations.filter((item) => item.methodId === draft.methodId && item.currency === selected?.account.balance.currency)
  const destination = destinationChoices.find((item) => item.id === draft.destinationId)
  const maximum = selected?.state === 'eligible' && method ? maximumWithdrawal(selected.funds.available.minor, method, options) : 0
  const limits = method ? withdrawalLimits(method, options) : null
  let quote: WithdrawalAmounts | null = null
  try { if (selected) quote = service.quote(draft, selected, options) } catch { /* Validation is announced on review. */ }
  const invalidId = requestedId !== null && !accounts.some((item) => item.account.id === requestedId) && !selected

  function change(next: WithdrawalDraft) {
    setDraft(next)
    setAck(false)
    setError('')
    key.current = ''
  }
  function openReview(event: FormEvent) {
    event.preventDefault()
    try {
      if (!selected) throw new Error('Select a trading account.')
      const amounts = service.quote(draft, selected, options)
      if (!amounts.debit) throw new Error('Withdrawal fees are not configured for this method.')
      key.current ||= crypto.randomUUID()
      saveWithdrawalDraft(owner, { draft, key: key.current })
      history.pushState({ withdrawalReview: true }, '', location.pathname + location.search + '#review')
      setError('')
      setReview(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not review the request.') }
  }
  function back() {
    if (history.state?.withdrawalReview) history.back()
    else {
      history.replaceState(null, '', location.pathname + location.search)
      setReview(false)
      setAck(false)
      setError('')
    }
  }
  async function submit() {
    if (inFlight.current || !ack || !key.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      const request = await service.submit(owner, draft, key.current, new AbortController().signal)
      visit(new URL(destinations.withdraw.path + '/' + request.id, location.origin))
    } catch (e) {
      setError((e instanceof Error ? e.message : 'Could not submit this request.') + ' Your selections are retained.')
    } finally { inFlight.current = false; setBusy(false) }
  }
  const summary = <WithdrawalSummary account={selected} method={method?.label} destination={destination} amounts={quote} />
  return <div className={'withdrawal-layout' + (review ? ' withdrawal-layout--review' : '')}>
    {review ? <>{summary}<GlassPanel className="portal-panel withdrawal-form" interactive={false}>
      <h2 ref={reviewTitle} tabIndex={-1}>Review withdrawal request</h2>
      <p className="deposit-muted">Confirm the destination and amount before reserving funds.</p>
      <label className="deposit-ack"><input type="checkbox" checked={ack} disabled={busy} onChange={(e) => setAck(e.target.checked)} />
        I understand this is a simulated request and no real payout will be processed.</label>
      {error && <p role="alert" className="creation-error">{error}</p>}
      <div className="deposit-actions">
        <button type="button" className="accounts-secondary" disabled={busy} onClick={back}><ArrowLeft size={16} aria-hidden="true" />Back</button>
        {busy ? <button type="button" className="accounts-secondary" disabled>Cancel</button>
          : <SiteLink className="accounts-secondary" href={destinations.overview.path}>Cancel</SiteLink>}
        <button type="button" className="portal-primary" disabled={busy || !ack} onClick={() => void submit()}>
          {busy ? 'Submitting…' : 'Confirm Withdrawal Request'} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </GlassPanel></> : <>
      <form className="withdrawal-config" onSubmit={openReview}>
        <MethodSelection options={options} method={draft.methodId} change={(methodId) => change({ ...draft, methodId, destinationId: '' })} />
        <GlassPanel className="portal-panel withdrawal-form" interactive={false}>
          <h2>Withdrawal details</h2>
          <label className="deposit-field">Trading account<select value={draft.accountId} onChange={(e) => change({ ...draft, accountId: e.target.value, destinationId: '' })}>
            <option value="">Choose an account</option>
            <optgroup label="Eligible">{accounts.filter((item) => item.state === 'eligible').map(({ account }) =>
              <option key={account.id} value={account.id}>{account.reference} · {account.name}</option>)}</optgroup>
            <optgroup label="Unavailable">{accounts.filter((item) => item.state !== 'eligible').map(({ account }) =>
              <option key={account.id} value={account.id}>{account.reference} · {account.name}</option>)}</optgroup>
          </select></label>
          {invalidId && <p className="withdrawal-notice" role="status"><CircleAlert size={16} aria-hidden="true" />Requested account is unavailable. Choose one of your accounts.</p>}
          {selected && <dl className="withdrawal-balances">
            <div><dt>Account balance</dt><dd>{money(selected.account.balance)}</dd></div>
            <div><dt>Withdrawable funds</dt><dd>{money(selected.funds.available)}</dd></div>
            <div><dt>Reserved funds</dt><dd>{money(selected.funds.reserved)}</dd></div>
          </dl>}
          {selected && <p className="deposit-muted">{selected.account.name} · {selected.account.platform} · {selected.account.balance.currency} · {selected.account.status}</p>}
          {selected && selected.state !== 'eligible' && <p className="withdrawal-notice" role="status"><CircleAlert size={16} aria-hidden="true" />{selected.reason}
            {selected.state.startsWith('verification_') && <SiteLink href={destinations.kyc.path}>View verification</SiteLink>}</p>}
          <label className="deposit-field">Sample payout destination<select value={draft.destinationId} onChange={(e) => change({ ...draft, destinationId: e.target.value })}>
            <option value="">Select a sample destination</option>
            {destinationChoices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select></label>
          <label className="deposit-field">Withdrawal amount ({selected?.account.balance.currency ?? 'USD'})
            <input inputMode="decimal" autoComplete="off" value={draft.amount} placeholder="0.00" onChange={(e) => change({ ...draft, amount: e.target.value })} /></label>
          <div className="deposit-actions">
            <button type="button" className="accounts-secondary" disabled={!maximum} onClick={() => change({ ...draft, amount: (maximum / 100).toFixed(2) })}>Use maximum</button>
            {limits && <p className="deposit-muted">Demo limits {moneyMinor(limits.minimum)}–{moneyMinor(limits.maximum)}</p>}
          </div>
          {!method?.fees && <p className="withdrawal-notice"><CircleAlert size={16} aria-hidden="true" />Fee rules are not configured for this method.</p>}
          {error && <p role="alert" className="creation-error">{error}</p>}
          <button type="submit" className="portal-primary" disabled={selected?.state !== 'eligible' || !method?.fees}>Continue to Review <ArrowRight size={16} aria-hidden="true" /></button>
        </GlassPanel>
      </form>
      {summary}
    </>}
  </div>
}

export default function WithdrawalPage({ owner, service, reference }: { owner: string; service: WithdrawalService; reference?: string }) {
  const revision = useFinancialRevision()
  const load = useCallback(async (signal: AbortSignal) => {
    const [options, accounts] = await Promise.all([service.options(signal), service.accounts(owner, signal)])
    return { options, accounts }
  }, [owner, service])
  const detail = useCallback((signal: AbortSignal) => reference ? service.detail(owner, reference, signal) : Promise.resolve(null), [owner, reference, service])
  const data = usePortalResource(load)
  const request = usePortalResource(detail, reference ? revision : 0, true)
  const requestData = request.state.status === 'success' ? request.state.data : null
  return <div className="withdrawal-page">
    <nav className="accounts-breadcrumb" aria-label="Breadcrumb">
      <SiteLink href={destinations.overview.path}>Dashboard</SiteLink><span aria-hidden="true">/</span>
      {reference ? <><SiteLink href={destinations.withdraw.path}>Withdraw Funds</SiteLink><span aria-hidden="true">/</span><span aria-current="page">Details</span></>
        : <><span>Funds</span><span aria-hidden="true">/</span><span aria-current="page">Withdraw Funds</span></>}
    </nav>
    <header className="deposit-header"><div>
      <p className="deposit-eyebrow"><ArrowUpFromLine size={16} aria-hidden="true" />Funds management</p>
      <h1>{reference ? 'Withdrawal details' : 'Withdraw Funds'}</h1>
      {!reference && <p>Select a trading account and review a simulated withdrawal.</p>}
    </div></header>
    {!reference && <p className="withdrawal-notice"><ShieldCheck size={17} aria-hidden="true" />This preview uses simulated funds and predefined destinations. No payment details are collected.</p>}
    {data.state.status !== 'success' ? <ResourceStatus status={data.state.status} retry={data.retry} />
      : reference ? request.state.status !== 'success' ? <ResourceStatus status={request.state.status} retry={request.retry} />
        : requestData ? <WithdrawalDetails request={requestData} owner={owner} service={service}
          accountReference={data.state.data.accounts.find(({ account }) => account.id === requestData.accountId)?.account.reference ?? 'Unavailable'} />
        : <GlassPanel className="portal-panel withdrawal-form" interactive={false}><h2>Withdrawal unavailable</h2><SiteLink className="accounts-back" href={destinations.withdraw.path}>Back to Withdraw Funds</SiteLink></GlassPanel>
      : <WithdrawalFlow key={location.search} owner={owner} service={service} options={data.state.data.options} initialAccounts={data.state.data.accounts} />}
  </div>
}
