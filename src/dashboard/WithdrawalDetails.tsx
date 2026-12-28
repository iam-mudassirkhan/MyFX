import { useRef, useState } from 'react'
import { ArrowLeft, Copy, Wallet } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { Modal } from '../components/ui/Modal'
import { destinations } from './navigation'
import { money, transactionDate } from './format'
import { canCancelWithdrawal, reservationFor, withdrawalLabels } from './withdrawalConfig'
import type { WithdrawalRequest, WithdrawalService } from './withdrawalDomain'

export function WithdrawalDetails({ request, owner, accountReference, service }: {
  request: WithdrawalRequest; owner: string; accountReference: string; service: WithdrawalService
}) {
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copy, setCopy] = useState('')
  const lock = useRef(false)
  const reservation = reservationFor(request)
  async function cancel() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      await service.cancel(owner, request.id, new AbortController().signal)
      setConfirm(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not cancel. Please try again.') }
    finally { lock.current = false; setBusy(false) }
  }
  async function copyReference() {
    try { await navigator.clipboard.writeText(request.id); setCopy('Reference copied.') }
    catch { setCopy('Could not copy. Select the reference manually.') }
  }

  return <GlassPanel className="portal-panel withdrawal-details" interactive={false}>
    <div className="withdrawal-status" role="status"><Wallet size={22} aria-hidden="true" /><h2>{withdrawalLabels[request.status]}</h2></div>
    <p className="deposit-muted">{request.status === 'pending_review'
      ? 'Your simulated withdrawal request has been submitted and is awaiting review. No real payout has been processed.'
      : request.status === 'reconciliation_required' ? 'The simulated outcome is uncertain. Funds remain reserved pending reconciliation.'
      : reservation.state === 'held' ? 'Funds remain reserved. No real payout has been processed.'
      : reservation.state === 'consumed' ? 'The simulated payout is settled and the reservation has been consumed.'
      : 'The reservation was released. The account balance was not debited.'}</p>
    <dl className="accounts-fields">{[
      ['Reference', request.id], ['Trading account', accountReference], ['Withdrawal method', request.methodLabel],
      ['Sample destination', request.destination.label], ['Currency', request.amounts.requested.currency],
      ['Requested amount', money(request.amounts.requested)], ['Reserved funds', money({ ...reservation.amount, minor: reservation.state === 'held' ? reservation.amount.minor : 0 })],
      ['Total account debit', money(request.amounts.debit)], ['Expected simulated payout', money(request.amounts.payout)],
      ['Submitted (UTC)', transactionDate(request.createdAt)],
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="deposit-actions">
      <button type="button" className="accounts-secondary" onClick={() => void copyReference()}><Copy size={16} aria-hidden="true" />Copy reference</button>
      <span role="status">{copy}</span>
    </div>
    <h3>Status history</h3>
    <ol className="withdrawal-history">{request.history.map((event, index) =>
      <li key={index}><strong>{withdrawalLabels[event.status]}</strong> <time dateTime={event.at}>{transactionDate(event.at)} UTC</time>
        {event.reason && <p>{event.reason}</p>}</li>)}</ol>
    <div className="deposit-actions">
      <SiteLink className="portal-primary" href={destinations.overview.path}>Return to Dashboard</SiteLink>
      <SiteLink className="accounts-secondary" href={destinations.accounts.path + '/' + encodeURIComponent(request.accountId)}>View Trading Account</SiteLink>
      <SiteLink className="accounts-secondary" href={destinations.transactions.path + '?accountId=' + encodeURIComponent(request.accountId)}>View Transactions</SiteLink>
      {canCancelWithdrawal(request.status) && <button type="button" className="accounts-secondary" onClick={() => { setError(''); setConfirm(true) }}>Cancel withdrawal</button>}
    </div>
    <SiteLink className="accounts-back" href={destinations.withdraw.path}><ArrowLeft size={15} aria-hidden="true" />Back to Withdraw Funds</SiteLink>
    {confirm && <Modal className="withdrawal-dialog" onClose={() => { if (!lock.current) setConfirm(false) }}>
      <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Cancel this withdrawal?</h2>
      <p>The funds will become available again. The account balance will stay the same.</p>
      {error && <p className="creation-error" role="alert">{error}</p>}
      <div className="deposit-actions">
        <button type="button" className="accounts-secondary" disabled={busy} onClick={() => setConfirm(false)}>Keep request</button>
        <button type="button" className="portal-primary" disabled={busy} onClick={() => void cancel()}>{busy ? 'Cancelling…' : 'Confirm cancellation'}</button>
      </div>
    </Modal>}
  </GlassPanel>
}
