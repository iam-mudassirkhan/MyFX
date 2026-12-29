import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowLeftRight, ArrowRight, CircleAlert, Copy, ShieldCheck, Wallet } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { visit } from '../routing'
import { useCardTilt } from '../hooks/useCardTilt'
import { destinations } from './navigation'
import { money, transactionDate } from './format'
import { FinancialSummary } from './FinancialSummary'
import { ResourceStatus } from './ResourceStatus'
import { usePortalResource } from './usePortalResource'
import { useFinancialRevision, useFundingRevision } from './useAccountRevision'
import { transferLabels } from './transferConfig'
import type { TransferAccount, TransferDraft, TransferOptions, TransferQuote, TransferService } from './transferDomain'
import './deposit.css'
import './withdrawal.css'
import './transfer.css'

const base = destinations.transfer.path
const accountLink = (id: string) => destinations.accounts.path + '/' + encodeURIComponent(id)
type ReviewState = { draft: TransferDraft; key: string }
function readReview(): ReviewState | null {
  if (location.hash !== '#review') return null
  const state = history.state?.transferReview as ReviewState | undefined
  return state && typeof state.key === 'string' && state.draft ? state : null
}
function TransferFlow({ owner, service, accounts: initialAccounts, options }: {
  owner: string; service: TransferService; accounts: readonly TransferAccount[]; options: TransferOptions
}) {
  const [accounts, setAccounts] = useState(initialAccounts)
  const [error, setError] = useState('')
  const revision = useFundingRevision()
  const lastRevision = useRef(revision)
  useEffect(() => {
    if (lastRevision.current === revision) return
    lastRevision.current = revision
    const controller = new AbortController()
    void service.accounts(owner, controller.signal).then((updated) => {
      if (!controller.signal.aborted) setAccounts(updated)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not refresh account balances. Please reload before confirming.')
    })
    return () => controller.abort()
  }, [owner, revision, service])
  const [restored] = useState(readReview)
  const requested = new URLSearchParams(location.search).get('accountId')
  const [draft, setDraft] = useState<TransferDraft>(() => restored?.draft ?? ({
    sourceId: requested !== null ? accounts.find(a => a.account.id === requested && a.sourceAllowed)?.account.id ?? ''
      : accounts.find(a => a.sourceAllowed)?.account.id ?? '',
    destinationId: '', amount: '',
  }))
  const [review, setReview] = useState(!!restored)
  const [ack, setAck] = useState(false)
  const [busy, setBusy] = useState(false)
  const key = useRef(restored?.key ?? '')
  const lock = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const tilt = useCardTilt('.transfer-account-card')
  const source = accounts.find(a => a.account.id === draft.sourceId)
  const destination = accounts.find(a => a.account.id === draft.destinationId)
  let quote: TransferQuote | null = null
  try { quote = service.quote(draft, accounts, options) } catch { /* Announced when continuing. */ }
  useEffect(() => {
    const pop = () => {
      const saved = readReview()
      if (saved) { setDraft(saved.draft); key.current = saved.key }
      setReview(!!saved); setAck(false); setError('')
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
  useEffect(() => { if (review) heading.current?.focus() }, [review])
  function change(next: TransferDraft) { setDraft(next); key.current = ''; setError(''); setAck(false) }
  function next(event: FormEvent) {
    event.preventDefault()
    try {
      service.quote(draft, accounts, options)
      key.current ||= crypto.randomUUID()
      history.pushState({ transferReview: { draft, key: key.current } }, '', location.pathname + location.search + '#review')
      setReview(true); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Check your transfer details.') }
  }
  function back() {
    if (history.state?.transferReview) history.back()
    else { history.replaceState(null, '', location.pathname + location.search); setReview(false); setAck(false); setError('') }
  }
  async function submit() {
    if (lock.current || !ack || !key.current) return
    lock.current = true; setBusy(true); setError('')
    try {
      const result = await service.submit(owner, draft, key.current, new AbortController().signal)
      visit(new URL(base + '/' + result.id, location.origin))
    } catch (e) { setError((e instanceof Error ? e.message : 'Transfer could not be submitted.') + ' Your selections are retained.') }
    finally { lock.current = false; setBusy(false) }
  }
  const summary = <FinancialSummary title="Transfer summary" rows={[
    ['Source account', source?.account.reference ?? '—'], ['Destination account', destination?.account.reference ?? '—'],
    ['Currency', source?.account.balance.currency ?? '—'], ['Transfer amount', quote ? money(quote.requested) : '—'],
    ['Demo fee', quote ? money(quote.fee) : '—'], ['Total source debit', quote ? money(quote.debit) : '—'],
    ['Destination credit', quote ? money(quote.credit) : '—'], ['Source balance after', quote ? money(quote.sourceAfter) : '—'],
    ['Destination balance after', quote ? money(quote.destinationAfter) : '—'],
    ['Available after transfer', quote ? money(quote.availableAfter) : '—'],
  ]} note="Limits and fees are provisional demo settings. Existing reservations remain protected." />
  function selector(kind: 'source' | 'destination') {
    const selected = kind === 'source' ? source : destination
    const field = kind === 'source' ? 'sourceId' : 'destinationId'
    return <GlassPanel className="portal-panel transfer-account-card glass-panel--raised" interactive={false}>
      <label className="deposit-field">{kind === 'source' ? 'From · Source account' : 'To · Destination account'}
        <select value={draft[field]} onChange={e => change({ ...draft, [field]: e.target.value, ...(kind === 'source' && e.target.value === draft.destinationId ? { destinationId: '' } : {}) })}>
          <option value="">Choose an account</option>
          {accounts.map(a => <option key={a.account.id} value={a.account.id}
            disabled={kind === 'source' ? !a.sourceAllowed : !a.destinationAllowed || a.account.id === draft.sourceId}>
            {a.account.reference} · {a.account.name}{(kind === 'source' ? !a.sourceAllowed : !a.destinationAllowed) ? ' · Unavailable' : ''}
          </option>)}
        </select>
      </label>
      {selected && <><p className="deposit-muted">{selected.account.platform} · {selected.account.balance.currency} · {selected.account.status}</p>
        <dl className="withdrawal-balances"><div><dt>Balance</dt><dd>{money(selected.account.balance)}</dd></div>
          {kind === 'source' && <><div><dt>Transferable funds</dt><dd>{money(selected.funds.available)}</dd></div>
            <div><dt>Reserved funds</dt><dd>{money(selected.funds.reserved)}</dd></div>
            <div><dt>Used margin</dt><dd>{money(selected.account.usedMargin)}</dd></div>
            <div><dt>Free margin</dt><dd>{money(selected.funds.freeMargin)}</dd></div>
            <div><dt>Floating P&amp;L</dt><dd>{money(selected.funds.floatingProfit, true)}</dd></div></>}
        </dl></>}
    </GlassPanel>
  }
  return <div className="transfer-layout">
    {review ? <GlassPanel className="portal-panel transfer-form" interactive={false}>
      <h2 ref={heading} tabIndex={-1}>Review internal transfer</h2>
      <p className="deposit-muted">Confirm the accounts and amounts shown in the summary.</p>
      {!quote && <p role="alert" className="creation-error">Balance or eligibility has changed. Go back and review your selections.</p>}
      <label className="deposit-ack"><input type="checkbox" checked={ack} disabled={busy} onChange={e => setAck(e.target.checked)} />
        I understand this transfer uses simulated funds only.</label>
      {error && <p role="alert" className="creation-error">{error}</p>}
      <div className="deposit-actions">
        <button className="accounts-secondary" type="button" disabled={busy} onClick={back}><ArrowLeft size={16} />Back</button>
        <SiteLink className="accounts-secondary" href={destinations.overview.path}>Cancel</SiteLink>
        <button className="portal-primary" type="button" disabled={busy || !ack || !quote} onClick={() => void submit()}>
          {busy ? 'Processing…' : 'Confirm Internal Transfer'} <ArrowRight size={16} /></button>
      </div>
    </GlassPanel> : <form className="transfer-form" onSubmit={next}>
      <div ref={tilt} className="transfer-selectors">{selector('source')}
        <div className="transfer-direction"><ArrowLeftRight size={19} aria-hidden="true" /><span className="sr-only">Transfer to</span></div>
        {selector('destination')}</div>
      {!accounts.some(a => a.sourceAllowed && accounts.some(b => b.destinationAllowed && b.account.id !== a.account.id)) &&
        <p className="withdrawal-notice" role="status"><CircleAlert size={16} />Two eligible live accounts are required. <SiteLink href={destinations.accounts.path}>View accounts</SiteLink></p>}
      {requested && !source && <p className="withdrawal-notice" role="status">The requested source account is unavailable.</p>}
      <GlassPanel className="portal-panel transfer-form" interactive={false}>
        <h2>Transfer amount</h2>
        <label className="deposit-field">Amount ({source?.account.balance.currency ?? 'USD'})
          <input inputMode="decimal" autoComplete="off" placeholder="0.00" value={draft.amount}
            onChange={e => change({ ...draft, amount: e.target.value })} /></label>
        <div className="deposit-actions">
          {options.quickAmounts.map(n => <button type="button" key={n} className="accounts-secondary"
            onClick={() => change({ ...draft, amount: (n / 100).toFixed(2) })}>{money({ minor: n, currency: 'USD' })}</button>)}
          <button type="button" className="accounts-secondary" disabled={!source?.sourceAllowed}
            onClick={() => change({ ...draft, amount: (Math.max(0, Math.min(options.maximum, (source?.funds.available.minor ?? 0) - (options.feeMinor ?? 0))) / 100).toFixed(2) })}>Use maximum</button>
        </div>
        <p className="deposit-muted">Demo limits {money({ minor: options.minimum, currency: 'USD' })}–{money({ minor: options.maximum, currency: 'USD' })}</p>
        {error && <p role="alert" className="creation-error">{error}</p>}
        <button className="portal-primary" type="submit" disabled={!source?.sourceAllowed}>Continue to Review <ArrowRight size={16} /></button>
      </GlassPanel>
    </form>}
    {summary}
  </div>
}
function TransferDetails({ owner, id, service }: { owner: string; id: string; service: TransferService }) {
  const revision = useFinancialRevision()
  const load = useCallback(async (signal: AbortSignal) => {
    const [request, accounts] = await Promise.all([service.detail(owner, id, signal), service.accounts(owner, signal)])
    return { request, accounts }
  }, [owner, id, service])
  const { state, retry } = usePortalResource(load, revision, true)
  const [copy, setCopy] = useState('')
  if (state.status !== 'success') return <ResourceStatus status={state.status} retry={retry} />
  const request = state.data.request
  if (!request) return <GlassPanel className="portal-panel" interactive={false}><h2>Transfer unavailable</h2><SiteLink href={destinations.transactions.path}>View transaction history</SiteLink></GlassPanel>
  const ref = (id: string) => state.data.accounts.find(a => a.account.id === id)?.account.reference ?? 'Unavailable'
  return <GlassPanel className="portal-panel transfer-form" interactive={false}>
    <h2><Wallet size={18} aria-hidden="true" /> {transferLabels[request.status]}</h2>
    <p>{request.status === 'completed' ? 'Your simulated internal transfer has been completed. No real funds have been transferred.'
      : ['pending', 'processing', 'reconciliation_required'].includes(request.status) ? 'Your simulated transfer request is awaiting processing.'
      : 'This simulated transfer did not settle.'}</p>
    <dl className="accounts-fields">{[
      ['Reference', request.id], ['Source', ref(request.sourceId)], ['Destination', ref(request.destinationId)],
      ['Amount', money(request.quote.requested)], ['Fee', money(request.quote.fee)], ['Source debit', money(request.quote.debit)],
      ['Destination credit', money(request.quote.credit)], ['Submitted', transactionDate(request.createdAt)],
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="deposit-actions"><button className="accounts-secondary" onClick={() => {
      void navigator.clipboard?.writeText(request.id).then(() => setCopy('Reference copied.'), () => setCopy('Copy unavailable. Select the reference above.'))
      if (!navigator.clipboard) setCopy('Copy unavailable. Select the reference above.')
    }}><Copy size={16} />Copy reference</button><span role="status">{copy}</span></div>
    <h3>Status history</h3><ol className="withdrawal-history">{request.history.map((e, i) => <li key={i}>{transferLabels[e.status]} · {transactionDate(e.at)}</li>)}</ol>
    <div className="deposit-actions">
      <SiteLink className="portal-primary" href={destinations.transactions.path + '/' + request.id}>View Transaction Details</SiteLink>
      <SiteLink className="accounts-secondary" href={accountLink(request.sourceId)}>View Source Account</SiteLink>
      <SiteLink className="accounts-secondary" href={accountLink(request.destinationId)}>View Destination Account</SiteLink>
      <SiteLink className="accounts-secondary" href={destinations.transactions.path}>Transaction History</SiteLink>
      <SiteLink className="accounts-secondary" href={destinations.overview.path}>Return to Dashboard</SiteLink>
    </div>
  </GlassPanel>
}
export default function TransferPage({ owner, service, reference }: { owner: string; service: TransferService; reference?: string }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [accounts, options] = await Promise.all([service.accounts(owner, signal), service.options(signal)])
    return { accounts, options }
  }, [owner, service])
  const { state, retry } = usePortalResource(load)
  return <div className="withdrawal-page transfer-page">
    <nav className="accounts-breadcrumb" aria-label="Breadcrumb"><SiteLink href={destinations.overview.path}>Dashboard</SiteLink>
      <span>/</span><SiteLink href={base}>Internal Transfer</SiteLink>{reference && <><span>/</span><span>Details</span></>}</nav>
    <header className="deposit-header"><div><p className="deposit-eyebrow"><ArrowLeftRight size={16} />Funds management</p>
      <h1>{reference ? 'Transfer details' : 'Internal Transfer'}</h1><p>Move simulated funds between eligible live trading accounts.</p></div></header>
    <p className="withdrawal-notice"><ShieldCheck size={17} aria-hidden="true" />Simulation only. No real funds are transferred.</p>
    {reference ? <TransferDetails owner={owner} id={reference} service={service} /> :
      state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} /> :
      <TransferFlow key={location.search} owner={owner} service={service} accounts={state.data.accounts} options={state.data.options} />}
  </div>
}
