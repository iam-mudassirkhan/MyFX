import { useCallback, useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Copy, Search } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { destinations } from './navigation'
import { money, transactionDate } from './format'
import { ResourceStatus } from './ResourceStatus'
import { usePortalResource } from './usePortalResource'
import { useAccountRevision } from './useAccountRevision'
import { historyStatuses, historyStatusLabel } from './mockHistory'
import type { PortalServices } from './domain'
import type { HistoryPage, HistoryQuery, HistoryStatus, HistoryTransaction, HistoryType } from './transactionDomain'
import './deposit.css'
import './withdrawal.css'
import './transaction-history.css'

const base = destinations.transactions.path
const detailLink = (id: string) => base + '/' + encodeURIComponent(id)
const icons = { deposit: ArrowDownLeft, withdrawal: ArrowUpRight, transfer: ArrowLeftRight }
const labels = { deposit: 'Deposit', withdrawal: 'Withdrawal', transfer: 'Internal transfer' }
function AccountName({ item }: { item: HistoryTransaction }) {
  return <>{item.accountReference}{item.destinationReference && <> <span aria-label="to">→</span> {item.destinationReference}</>}</>
}
function TypeIcon({ type }: { type: HistoryType }) {
  const Icon = icons[type]
  return <span className="history-icon"><Icon size={19} aria-hidden="true" /></span>
}
function Status({ status }: { status: HistoryStatus }) {
  return <span className={'history-status history-status--' + status}>{historyStatusLabel(status)}</span>
}
function HistoryDetails({ item }: { item: HistoryTransaction }) {
  const [copy, setCopy] = useState('')
  async function copyId() {
    try { await navigator.clipboard.writeText(item.id); setCopy('Reference copied.') }
    catch { setCopy('Copy unavailable. Select the reference above.') }
  }
  const rows = [
    ['Reference', item.id], ['Type', labels[item.type]], ['Account', item.accountReference],
    ...(item.destinationReference ? [['Destination account', item.destinationReference]] : []),
    ['Method', item.method], ...(item.destinationLabel ? [['Sample destination', item.destinationLabel]] : []),
    ['Requested amount', money(item.requested)], ['Currency', item.requested.currency],
    ['Fee', item.fee ? money(item.fee) : 'Not recorded'], ['Amount', money(item.amount, item.type !== 'transfer')],
    ['Created', transactionDate(item.createdAt)], ['Last updated', transactionDate(item.updatedAt)],
  ]
  return <GlassPanel className="portal-panel history-details" interactive={false}>
    <div className="history-title"><TypeIcon type={item.type} /><h2>{labels[item.type]}</h2><Status status={item.status} /></div>
    <dl className="accounts-fields">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {item.legacy && <p className="deposit-muted">Historical sample. Additional details were not recorded.</p>}
    <div className="deposit-actions"><button className="accounts-secondary" type="button" onClick={() => void copyId()}><Copy size={16} />Copy reference</button><span role="status">{copy}</span></div>
    <h3>Status history</h3>
    <ol className="withdrawal-history">{item.history.map((event, i) => <li key={i}><strong>{historyStatusLabel(event.status)}</strong> · {transactionDate(event.at)}</li>)}</ol>
    <div className="deposit-actions">
      {item.detailPath && <SiteLink className="portal-primary" href={item.detailPath}>View {item.type} details <ArrowRight size={16} /></SiteLink>}
      <SiteLink className="accounts-secondary" href={destinations.accounts.path + '/' + encodeURIComponent(item.accountId)}>View account</SiteLink>
      {item.destinationId && <SiteLink className="accounts-secondary" href={destinations.accounts.path + '/' + encodeURIComponent(item.destinationId)}>View destination</SiteLink>}
      <SiteLink className="accounts-secondary" href={base}>Back to history</SiteLink>
    </div>
  </GlassPanel>
}
function useHistoryResults(load: (signal: AbortSignal) => Promise<HistoryPage>, revision: number) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{ status: 'loading' } | { status: 'error' } | { status: 'success'; data: HistoryPage }>({ status: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ status: 'success', data }) },
      () => { if (!controller.signal.aborted) setState({ status: 'error' }) },
    )
    return () => controller.abort()
  }, [load, revision, version])
  return { state, retry: () => setVersion(v => v + 1) }
}

function HistoryList({ owner, services }: { owner: string; services: PortalServices }) {
  const initialAccount = new URLSearchParams(location.search).get('accountId') ?? ''
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [type, setType] = useState<HistoryQuery['type']>('all')
  const [status, setStatus] = useState<HistoryQuery['status']>('all')
  const [account, setAccount] = useState(initialAccount)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState<HistoryQuery['sort']>('newest')
  const [cursor, setCursor] = useState('0')
  const revision = useAccountRevision()
  useEffect(() => {
    const timer = window.setTimeout(() => { setTerm(search); setCursor('0') }, 180)
    return () => window.clearTimeout(timer)
  }, [search])
  const accountLoad = useCallback((signal: AbortSignal) => services.accounts.list(owner, signal), [services, owner])
  const accounts = usePortalResource(accountLoad, revision)
  const load = useCallback((signal: AbortSignal) => services.history.list(owner, {
    search: term, type, status, accountId: account || undefined, from, to, sort, cursor, limit: 10,
  }, signal), [services, owner, term, type, status, account, from, to, sort, cursor])
  const result = useHistoryResults(load, revision)
  function clear() {
    setSearch(''); setTerm(''); setType('all'); setStatus('all'); setAccount('')
    setFrom(''); setTo(''); setSort('newest'); setCursor('0')
  }
  return <>
    <GlassPanel className="portal-panel history-filters" interactive={false}>
      <div className="history-title"><h2>Filter activity</h2><button type="button" className="accounts-secondary" onClick={clear}>Clear filters</button></div>
      <div className="history-filter-grid">
        <label className="deposit-field">Search <span className="history-search"><Search size={16} aria-hidden="true" /><input type="search" placeholder="Reference, account or method" value={search} onChange={e => setSearch(e.target.value)} /></span></label>
        <label className="deposit-field">Type<select aria-label="Type" value={type} onChange={e => { setType(e.target.value as HistoryQuery['type']); setCursor('0') }}>
          <option value="all">All types</option><option value="deposit">Deposits</option><option value="withdrawal">Withdrawals</option><option value="transfer">Internal transfers</option></select></label>
        <label className="deposit-field">Status<select aria-label="Status" value={status} onChange={e => { setStatus(e.target.value as HistoryQuery['status']); setCursor('0') }}>
          <option value="all">All statuses</option>{historyStatuses.map(s => <option key={s} value={s}>{historyStatusLabel(s)}</option>)}</select></label>
        <label className="deposit-field">Trading account<select aria-label="Trading account" value={account} onChange={e => { setAccount(e.target.value); setCursor('0') }}>
          <option value="">All accounts</option>{accounts.state.status === 'success' && accounts.state.data.items.map(a => <option key={a.id} value={a.id}>{a.reference}</option>)}</select></label>
        <label className="deposit-field">From (UTC)<input type="date" value={from} onChange={e => { setFrom(e.target.value); setCursor('0') }} /></label>
        <label className="deposit-field">To (UTC)<input type="date" value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setCursor('0') }} /></label>
        <label className="deposit-field">Sort by<select aria-label="Sort by" value={sort} onChange={e => { setSort(e.target.value as HistoryQuery['sort']); setCursor('0') }}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount">Highest amount</option></select></label>
      </div>
    </GlassPanel>
    {result.state.status !== 'success' ? <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={result.state.status} retry={result.retry} /></GlassPanel> : <>
      <section className="history-stats" aria-label="Activity summary">
        {[
          ['Completed deposits', money({ minor: result.state.data.summary.deposits, currency: 'USD' })],
          ['Completed withdrawal debits', money({ minor: result.state.data.summary.withdrawals, currency: 'USD' })],
          ['Internal transfer volume', money({ minor: result.state.data.summary.transfers, currency: 'USD' })],
          ['Pending transactions', String(result.state.data.summary.pending)],
        ].map(([label, value]) => <GlassPanel key={label} className="portal-panel history-stat" interactive={false}><span>{label}</span><strong>{value}</strong></GlassPanel>)}
      </section>
      <p className="deposit-muted">Summary covers the selected date range and account in USD. Transfers are not external funding.</p>
      <GlassPanel className="portal-panel history-list" interactive={false}>
        <div className="history-title"><h2>Financial activity</h2><span role="status">{result.state.data.total} results</span></div>
        {!result.state.data.items.length ? <p className="portal-data-state">No transactions match your filters.</p> :
          <div className="history-table-wrap" tabIndex={0} role="region" aria-label="Transaction table">
            <table className="history-table"><thead><tr>{['Reference / date', 'Type', 'Account', 'Method', 'Amount', 'Status', 'Action'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>{result.state.data.items.map(item => <tr key={item.id}>
                <th scope="row" data-label="Reference"><SiteLink href={detailLink(item.id)}>{item.id}</SiteLink><small>{transactionDate(item.createdAt)}</small></th>
                <td data-label="Type"><span className="history-title"><TypeIcon type={item.type} />{labels[item.type]}</span></td>
                <td data-label="Account"><AccountName item={item} /></td><td data-label="Method">{item.method}</td>
                <td data-label="Amount">{money(item.amount, item.type !== 'transfer')}</td><td data-label="Status"><Status status={item.status} /></td>
                <td data-label="Action"><SiteLink className="accounts-secondary" href={detailLink(item.id)}>Details <ArrowRight size={14} /></SiteLink></td>
              </tr>)}</tbody></table>
          </div>}
        <div className="deposit-actions">
          <button className="accounts-secondary" type="button" disabled={cursor === '0'} onClick={() => setCursor(String(Math.max(0, Number(cursor) - 10)))}>Previous</button>
          <button className="accounts-secondary" type="button" disabled={!result.state.data.nextCursor} onClick={() => setCursor(result.state.status === 'success' ? result.state.data.nextCursor ?? cursor : cursor)}>Next</button>
        </div>
      </GlassPanel>
    </>}
    <SiteLink className="accounts-secondary" href={'/client/reports/transactions' + location.search}>Preview transaction report</SiteLink>
    <p className="portal-footnote">All transactions are simulated.</p>
  </>
}
export default function TransactionHistoryPage({ owner, services, reference }: { owner: string; services: PortalServices; reference?: string }) {
  const revision = useAccountRevision()
  const load = useCallback((signal: AbortSignal) => reference ? services.history.detail(owner, reference, signal) : Promise.resolve(null), [owner, reference, services])
  const { state, retry } = usePortalResource(load, reference ? revision : 0)
  return <div className="withdrawal-page history-page">
    <nav className="accounts-breadcrumb" aria-label="Breadcrumb"><SiteLink href={destinations.overview.path}>Dashboard</SiteLink><span>/</span>
      <SiteLink href={base}>Transaction History</SiteLink>{reference && <><span>/</span><span>Details</span></>}</nav>
    <header className="deposit-header"><div><p className="deposit-eyebrow">Funds management</p><h1>{reference ? 'Transaction details' : 'Transaction History'}</h1>
      <p>Review your simulated deposits, withdrawals and internal transfers.</p></div></header>
    {reference ? state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} />
      : state.data ? <HistoryDetails item={state.data} />
      : <GlassPanel className="portal-panel" interactive={false}><h2>Transaction not found</h2><SiteLink href={base}>Back to history</SiteLink></GlassPanel>
      : <HistoryList owner={owner} services={services} />}
  </div>
}
