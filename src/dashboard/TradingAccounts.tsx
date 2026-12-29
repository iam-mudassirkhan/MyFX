import { useCallback, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Check, Copy, Monitor, Plus, Search } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { FinancialCards } from './ClientOverview'
import { PerformancePanel } from './PerformancePanel'
import { PortalMenu } from './PortalMenu'
import { Ellipsis } from 'lucide-react'
import { ResourceStatus } from './ResourceStatus'
import { usePortalResource } from './usePortalResource'
import { useFinancialRevision, useFundingRevision } from './useAccountRevision'
import { destinations } from './navigation'
import { money, transactionDate } from './format'
import type { PortalServices, PortalSession, TradingAccount } from './domain'
import { VerificationIndicator } from './VerificationIndicator'
import { transactionLabels } from './depositConfig'
import { withdrawalLabels } from './withdrawalConfig'
import { FeaturedAccountBadge } from './FeaturedAccount'
import { featuredAccountBadge } from './accountFeature'
import './trading-accounts.css'

const accountPath = (id: string) => destinations.accounts.path + '/' + encodeURIComponent(id)
type Kind = TradingAccount['kind']

function AccountHeader({ detail = false }: { detail?: boolean }) {
  return <header className="accounts-page-header">
    <nav aria-label="Breadcrumb" className="accounts-breadcrumb">
      <SiteLink href={destinations.overview.path}>Dashboard</SiteLink><span aria-hidden="true">/</span>
      {detail ? <><SiteLink href={destinations.accounts.path}>My Trading Accounts</SiteLink><span aria-hidden="true">/</span><span aria-current="page">Account Details</span></> : <span aria-current="page">My Trading Accounts</span>}
    </nav>
    <div className="accounts-header-row">
      <div><h1>{detail ? 'Account Details' : 'My Trading Accounts'}</h1>
        <p>{detail ? 'Review account information and available actions.' : 'Manage and monitor your live and demo trading accounts.'}</p></div>
      {!detail && <div className="accounts-header-actions">
        <SiteLink className="portal-primary" href={destinations.live.path}><Plus size={16} aria-hidden="true" />Open Live Account</SiteLink>
        <SiteLink className="accounts-secondary" href={destinations.demo.path}><Plus size={16} aria-hidden="true" />Open Demo Account</SiteLink>
      </div>}
    </div>
  </header>
}

function Summary({ services, userId, kind }: { services: PortalServices['accounts']; userId: string; kind: Kind }) {
  const revision = useFundingRevision()
  const load = useCallback((signal: AbortSignal) => services.summary(userId, kind, signal), [services, userId, kind])
  const { state, retry } = usePortalResource(load, revision, true)
  return <section className="accounts-summary" aria-label="Account financial summary">
    <div className="accounts-section-title"><h2>Financial Summary</h2><span>All {kind} accounts · Demo data</span></div>
    {state.status === 'success' ? <FinancialCards summary={state.data} /> :
      <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={state.status} retry={retry} /></GlassPanel>}
  </section>
}

function Status({ status }: { status: TradingAccount['status'] }) {
  return <span className={'portal-account-status portal-status-' + status}>{status}</span>
}

const sortOptions = ['Account number', 'Account type', 'Balance', 'Equity'] as const
type Sort = typeof sortOptions[number]
const noAccounts: readonly TradingAccount[] = []

export function TradingAccountsPage({ session, services }: { session: PortalSession; services: PortalServices }) {
  const userId = session.user.id
  const revision = useFundingRevision()
  const load = useCallback((signal: AbortSignal) => services.accounts.list(userId, signal), [services, userId])
  const { state, retry } = usePortalResource(load, revision, true)
  const [kind, setKind] = useState<Kind>(() => new URLSearchParams(location.search).get('kind') === 'demo' ? 'demo' : 'live')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState<Sort>('Account number')
  const [descending, setDescending] = useState(false)
  const loadFunds = useCallback((signal: AbortSignal) => services.withdrawals.accounts(userId, signal), [services, userId])
  const withdrawalAccounts = usePortalResource(loadFunds, revision, true).state
  const items = state.status === 'success' ? state.data.items : noAccounts
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    const value = (a: TradingAccount) => sort === 'Balance' ? a.balance.minor : sort === 'Equity' ? a.equity.minor : sort === 'Account type' ? a.name : a.reference
    return items.filter((a) => a.kind === kind && (status === 'all' || a.status === status) &&
      [a.reference, a.name, a.platform, a.balance.currency].some((part) => part.toLowerCase().includes(query)))
      .sort((a, b) => {
        const x = value(a), y = value(b)
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * (descending ? -1 : 1)
      })
  }, [items, kind, search, status, sort, descending])
  return <div className="accounts-page">
    <AccountHeader />
    {kind === 'live' && items.some((a) => a.kind === 'live' && a.status === 'pending') &&
      <VerificationIndicator service={services.verification} userId={userId} />}
    <Summary services={services.accounts} userId={userId} kind={kind} />
    <GlassPanel className="portal-panel accounts-list" interactive={false}>
      <div className="accounts-section-title"><h2>Trading Accounts</h2><span>Simulated accounts</span></div>
      <div className="portal-account-tabs" role="group" aria-label="Trading account type">
        {(['live', 'demo'] as const).map((category) => <button key={category} type="button" aria-pressed={kind === category}
          onClick={() => { setKind(category); setSearch(''); setStatus('all') }}>
          {category === 'live' ? 'Live' : 'Demo'} Accounts {state.status === 'success' && '(' + items.filter((a) => a.kind === category).length + ')'}
        </button>)}
      </div>
      <div className="accounts-filters">
        <label className="accounts-search"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Search accounts" placeholder="Search accounts" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label>Status <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          {['all', 'active', 'pending', 'restricted', 'inactive'].map((s) => <option value={s} key={s}>{s === 'all' ? 'All statuses' : s[0].toUpperCase() + s.slice(1)}</option>)}
        </select></label>
        <label>Sort by <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{sortOptions.map((s) => <option key={s}>{s}</option>)}</select></label>
        <button className="accounts-secondary" type="button" onClick={() => setDescending((v) => !v)} aria-label={descending ? 'Descending, sort ascending' : 'Ascending, sort descending'}>{descending ? 'Descending' : 'Ascending'}</button>
      </div>
      {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} /> :
        filtered.length ? <div className="accounts-table-wrap" role="region" aria-label="Trading accounts" tabIndex={0}>
          <table className="accounts-table">
            <thead><tr>{['Account number', 'Account type', 'Platform', 'Currency', 'Balance', 'Equity', 'Leverage', 'Status', 'Actions'].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{filtered.map((a) => <tr key={a.id} className={featuredAccountBadge(a.name) ? 'portal-featured-account' : undefined}>
              <th scope="row" data-label="Account number"><SiteLink href={accountPath(a.id)}>{a.reference}</SiteLink></th>
              <td data-label="Account type">{a.name} <FeaturedAccountBadge name={a.name} /></td><td data-label="Platform">{a.platform}</td><td data-label="Currency">{a.balance.currency}</td>
              <td data-label="Balance">{money(a.balance)}{withdrawalAccounts.status === 'success' && withdrawalAccounts.data
                .filter((item) => item.account.id === a.id && item.funds.reserved.minor > 0)
                .map(({ funds }) => <small className="accounts-reserved" key={a.id}>Reserved {money(funds.reserved)}</small>)}</td><td data-label="Equity">{money(a.equity)}</td>
              <td data-label="Leverage">{a.leverage}</td><td data-label="Status"><Status status={a.status} /></td>
              <td data-label="Actions"><PortalMenu label={'Actions for ' + a.reference} className="accounts-row-menu" trigger={<Ellipsis size={19} aria-hidden="true" />}>
                <SiteLink href={accountPath(a.id)}>View account details</SiteLink>
                {accountMoneyActions(a).map(({ label, path, icon: Icon }) => <SiteLink key={path} href={path}><Icon size={15} aria-hidden="true" />{label}</SiteLink>)}
                <SiteLink href={accountPath(a.id) + '/platform'}>Platform information</SiteLink>
              </PortalMenu></td>
            </tr>)}</tbody>
          </table>
        </div> : <p className="portal-data-state" role="status">{search || status !== 'all' ? 'No accounts match your filters.' : 'No ' + kind + ' accounts to display.'}</p>}
    </GlassPanel>
    <p className="portal-footnote">All balances and account information shown here are simulated.</p>
  </div>
}

function CopyReference({ reference }: { reference: string }) {
  const [feedback, setFeedback] = useState<'idle' | 'copied' | 'error'>('idle')
  async function copy() {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(reference)
      setFeedback('copied')
    } catch { setFeedback('error') }
  }
  return <div className="accounts-copy">
    <button type="button" className="accounts-secondary" onClick={() => void copy()}>
      {feedback === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}Copy account number
    </button>
    <span role="status">{feedback === 'copied' ? 'Account number copied.' : feedback === 'error' ? 'Could not copy. Please select the account number manually.' : ''}</span>
  </div>
}

function accountMoneyActions(account: TradingAccount) {
  const context = '?accountId=' + encodeURIComponent(account.id)
  if (account.kind !== 'live' || account.status !== 'active') return []
  return [
    { label: 'Deposit funds', path: destinations.deposit.path + context, icon: ArrowDownToLine },
    { label: 'Withdraw funds', path: destinations.withdraw.path + context, icon: ArrowUpFromLine },
    { label: 'Internal transfer', path: destinations.transfer.path + context, icon: ArrowLeftRight },
  ]
}

function AccountActions({ account }: { account: TradingAccount }) {
  const actions = accountMoneyActions(account)
  return <GlassPanel className="portal-panel accounts-actions-panel" interactive={false}>
    <div className="accounts-section-title"><h2>Quick Actions</h2></div>
    <div className="accounts-action-grid">
      {actions.map(({ label, path, icon: Icon }) =>
        <GlassPanel key={path} className="accounts-action-tile glass-panel--raised"><SiteLink href={path}><Icon size={20} aria-hidden="true" />{label}<ArrowRight size={14} aria-hidden="true" /></SiteLink></GlassPanel>)}
      <GlassPanel className="accounts-action-tile glass-panel--raised"><SiteLink href={accountPath(account.id) + '/platform'}><Monitor size={20} aria-hidden="true" />Platform information<ArrowRight size={14} aria-hidden="true" /></SiteLink></GlassPanel>
    </div>
    {(account.kind === 'demo' || account.status !== 'active') && <p className="portal-footnote">Money actions are unavailable for this account.</p>}
    <SiteLink className="accounts-back" href={destinations.accounts.path}><ArrowLeft size={16} aria-hidden="true" />Back to My Trading Accounts</SiteLink>
  </GlassPanel>
}

function AccountInformation({ account }: { account: TradingAccount }) {
  const fields = [
    ['Account type', account.name], ['Category', account.kind === 'live' ? 'Live' : 'Demo'],
    ['Platform', account.platform], ['Currency', account.balance.currency], ['Leverage', account.leverage],
    ['Created', account.createdAt ? transactionDate(account.createdAt) : 'Unavailable'],
  ]
  const free = { ...account.equity, minor: account.equity.minor - account.usedMargin.minor }
  const profit = { ...account.equity, minor: account.equity.minor - account.balance.minor }
  const financials = [['Balance', money(account.balance)], ['Equity', money(account.equity)],
    ['Used Margin', money(account.usedMargin)], ['Free Margin', money(free)], ['Floating P&L', money(profit, true)],
    ['Margin Level', account.marginLevelBasisPoints === undefined ? 'Not applicable' : (account.marginLevelBasisPoints / 100).toFixed(2) + '%']]
  return <>
    <GlassPanel className="portal-panel accounts-information" interactive={false}>
      <div className="accounts-section-title"><h2>{account.reference}</h2><Status status={account.status} /></div>
      <CopyReference reference={account.reference} />
      <dl className="accounts-fields">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </GlassPanel>
    <GlassPanel className="portal-panel accounts-information" interactive={false}>
      <div className="accounts-section-title"><h2>Financial Information</h2><span>Demo data</span></div>
      <dl className="accounts-fields">{financials.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </GlassPanel>
  </>
}

function AccountDeposits({ services, userId, accountId }: { services: PortalServices; userId: string; accountId: string }) {
  const revision = useFinancialRevision()
  const load = useCallback((signal: AbortSignal) => services.deposits.forAccount(userId, accountId, signal), [services, userId, accountId])
  const { state, retry } = usePortalResource(load, revision, true)
  if (state.status === 'success' && !state.data.length) return null
  return <GlassPanel className="portal-panel accounts-information" interactive={false}>
    <h2>Deposit requests</h2>
    {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} /> : <dl className="accounts-fields">
      {state.data.map((d) => <div key={d.id}><dt><SiteLink href={destinations.deposit.path + '/' + d.id}>{d.id}</SiteLink></dt>
        <dd>{money(d.amounts.requested)} · {transactionLabels[d.status]}</dd></div>)}
    </dl>}
  </GlassPanel>
}

function AccountTransfers({ services, userId, accountId }: { services: PortalServices; userId: string; accountId: string }) {
  const revision = useFinancialRevision()
  const load = useCallback((signal: AbortSignal) => services.history.list(userId, { accountId, type: 'transfer', limit: 10 }, signal), [services, userId, accountId])
  const { state, retry } = usePortalResource(load, revision, true)
  if (state.status === 'success' && !state.data.items.length) return null
  return <GlassPanel className="portal-panel accounts-information" interactive={false}>
    <h2>Internal transfers</h2>
    {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} /> : <dl className="accounts-fields">
      {state.data.items.filter(t => !t.legacy).map(t => <div key={t.id}><dt><SiteLink href={destinations.transactions.path + '/' + t.id}>{t.id}</SiteLink></dt>
        <dd>{money({ ...t.amount, minor: t.destinationId === accountId ? t.amount.minor : -t.amount.minor }, true)} · {t.status.replaceAll('_', ' ')}</dd></div>)}
    </dl>}
    <SiteLink className="accounts-back" href={destinations.transactions.path + '?accountId=' + encodeURIComponent(accountId)}>View account transactions</SiteLink>
  </GlassPanel>
}

function AccountWithdrawals({ services, userId, accountId }: { services: PortalServices; userId: string; accountId: string }) {
  const revision = useFundingRevision()
  const load = useCallback(async (signal: AbortSignal) => {
    const [accounts, requests] = await Promise.all([
      services.withdrawals.accounts(userId, signal), services.withdrawals.forAccount(userId, accountId, signal),
    ])
    return { account: accounts.find((item) => item.account.id === accountId), requests }
  }, [services, userId, accountId])
  const { state, retry } = usePortalResource(load, revision, true)
  return <GlassPanel className="portal-panel accounts-information" interactive={false}>
    <div className="accounts-section-title"><h2>Withdrawal funds</h2></div>
    {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} />
      : state.data.account && <>
        <dl className="accounts-fields">
          <div><dt>Withdrawable funds</dt><dd>{money(state.data.account.funds.available)}</dd></div>
          <div><dt>Reserved funds</dt><dd>{money(state.data.account.funds.reserved)}</dd></div>
        </dl>
        {state.data.account.state !== 'eligible' && <p className="portal-footnote">{state.data.account.reason}</p>}
        {state.data.requests.length > 0 && <dl className="accounts-fields">
          {[...state.data.requests].reverse().map((request) => <div key={request.id}>
            <dt><SiteLink className="accounts-detail-link" href={destinations.withdraw.path + '/' + request.id}>{request.id}</SiteLink></dt>
            <dd>{money(request.amounts.requested)} · {withdrawalLabels[request.status]}</dd>
          </div>)}
        </dl>}
      </>}
  </GlassPanel>
}

export function AccountDetailsPage({ session, services, accountId }: { session: PortalSession; services: PortalServices; accountId: string }) {
  const userId = session.user.id
  const revision = useFundingRevision()
  const load = useCallback((signal: AbortSignal) => services.accounts.detail(userId, accountId, signal), [services, userId, accountId])
  const { state, retry } = usePortalResource(load, revision, true)
  return <div className="accounts-page">
    <AccountHeader detail />
    {state.status !== 'success' ? <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={state.status} retry={retry} /></GlassPanel>
      : !state.data ? <GlassPanel className="portal-status-panel" interactive={false}>
        <h2>Account not found</h2><p>This account is unavailable or does not belong to your profile.</p>
        <SiteLink className="accounts-back" href={destinations.accounts.path}><ArrowLeft size={16} aria-hidden="true" />Back to My Trading Accounts</SiteLink>
      </GlassPanel> : <>
        <div className="accounts-detail-grid"><AccountInformation account={state.data} /></div>
        {state.data.kind === 'live' && <>
          <AccountWithdrawals services={services} userId={userId} accountId={accountId} />
          <AccountDeposits services={services} userId={userId} accountId={accountId} />
          <AccountTransfers services={services} userId={userId} accountId={accountId} />
        </>}
        {state.data.kind === 'live' && state.data.status === 'pending' && <VerificationIndicator service={services.verification} userId={userId} />}
        <div className="accounts-detail-grid">
          <PerformancePanel service={services.dashboard} accounts={services.accounts} accountId={accountId} userId={userId} />
          <AccountActions account={state.data} />
        </div>
        <SiteLink className="accounts-secondary" href={destinations.transactions.path + '?accountId=' + encodeURIComponent(accountId)}>View transaction history</SiteLink>
          <SiteLink className="accounts-secondary" href={destinations.reports.path + '/account-statement?accountId=' + encodeURIComponent(accountId)}>Account statement</SiteLink>
        <p className="portal-footnote">Financial and performance data are simulated. Account actions are planned and do not move funds.</p>
      </>}
  </div>
}

export function PlatformInformation({ session, services, accountId }: { session: PortalSession; services: PortalServices; accountId: string }) {
  const load = useCallback((signal: AbortSignal) => services.accounts.detail(session.user.id, accountId, signal), [services, session.user.id, accountId])
  const { state, retry } = usePortalResource(load)
  return <GlassPanel className="portal-status-panel" interactive={false}>
    <Monitor size={30} aria-hidden="true" /><h1>Platform information</h1>
    {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} />
      : state.data ? <><p>{state.data.platform} · {state.data.reference}</p><p>Platform connectivity is planned for a future integration.</p></>
        : <p>Account not found or unavailable.</p>}
    <SiteLink className="accounts-back" href={state.status === 'success' && state.data ? accountPath(accountId) : destinations.accounts.path}>
      <ArrowLeft size={16} aria-hidden="true" />{state.status === 'success' && state.data ? 'Back to account details' : 'Back to My Trading Accounts'}
    </SiteLink>
  </GlassPanel>
}
