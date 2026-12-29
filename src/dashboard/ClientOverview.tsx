import { useCallback, useState } from 'react'
import {
  ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, ChartNoAxesColumnIncreasing,
  Coins, Ellipsis, Layers3, Wallet,
} from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import type { AccountSummary, PortalServices, PortalSession, TradingAccount } from './domain'
import { money, transactionDate } from './format'
import { destinations, quickActions } from './navigation'
import { PerformancePanel } from './PerformancePanel'
import { PortalMenu } from './PortalMenu'
import { usePortalResource } from './usePortalResource'
import { useFinancialRevision, useFundingRevision } from './useAccountRevision'
import { ResourceStatus } from './ResourceStatus'
import { VerificationIndicator } from './VerificationIndicator'
import { withdrawalLabels } from './withdrawalConfig'
import { FeaturedAccountBadge } from './FeaturedAccount'
import { featuredAccountBadge } from './accountFeature'
import { NotificationPreview } from './notifications/NotificationWidgets'

const candles = [41, 46, 42, 49, 53, 50, 62, 60, 67, 58, 55, 64, 60, 67, 64, 82, 75, 73, 95, 89, 105, 100, 111, 103, 115, 126, 119, 136, 123, 131, 144, 138, 148, 139, 151, 157, 151, 161]

function Welcome({ name }: { name: string }) {
  return (
    <GlassPanel className="portal-welcome" interactive={false}>
      <svg className="portal-candles" viewBox="0 0 570 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {[30, 70, 110, 150].map((y) => <path key={y} d={'M0 ' + y + 'H570'} stroke="#ffffff10" />)}
        {candles.slice(1).map((close, index) => {
          const start = candles[index]
          const rising = close > start
          const x = 13 + index * 15
          const y = 177 - Math.max(start, close)
          const height = Math.max(3, Math.abs(close - start))
          const color = rising && index % 3 === 0 ? '#ccc4c6' : 'var(--brand-red)'
          return <g key={x} fill={color} stroke={color} opacity={rising ? '.74' : '.43'}>
            <line x1={x} x2={x} y1={y - 5 - index % 5} y2={y + height + 8} strokeWidth="1" />
            <rect x={x - 3} y={y} width="6" height={height} stroke="none" />
          </g>
        })}
      </svg>
      <div className="portal-welcome-copy">
        <h1>Welcome Back, {name}!</h1>
        <p>Manage your accounts, funds and trading activity in one place.</p>
      </div>
    </GlassPanel>
  )
}

export function FinancialCards({ summary }: { summary: AccountSummary }) {
  const profit = summary.floatingProfit.minor
  const percent = summary.returnBasisPoints
  const metrics = [
    { label: 'Total Balance', icon: Wallet, value: summary.balance },
    { label: 'Total Equity', icon: Layers3, value: summary.equity },
    { label: 'Free Margin', icon: Coins, value: summary.freeMargin },
    { label: 'Floating P&L', icon: ChartNoAxesColumnIncreasing, value: summary.floatingProfit, signed: true },
  ]
  return <section className="portal-statistics" aria-label="Account balances">{metrics.map(({ label, icon: Icon, value, signed }) => (
    <GlassPanel key={label} className="portal-stat glass-panel--raised">
      <span className="portal-stat-icon"><Icon size={26} strokeWidth={1.65} aria-hidden="true" /></span>
      <dl><dt>{label}</dt><dd className={signed ? (profit > 0 ? 'portal-positive' : profit < 0 ? 'portal-negative' : undefined) : undefined}>
        {money(value, signed)}{signed && <small> ({percent > 0 ? '+' : ''}{(percent / 100).toFixed(2)}%)</small>}
      </dd></dl>
    </GlassPanel>
  ))}</section>
}

function QuickActions() {
  return <GlassPanel className="portal-panel portal-quick" interactive={false}>
    <div className="portal-panel-heading"><h2>Quick Actions</h2></div>
    <div className="portal-quick-grid">
      {quickActions.map(({ path, label, icon: Icon }) => <GlassPanel key={path} className="portal-quick-card glass-panel--raised">
        <SiteLink href={path}><Icon size={22} strokeWidth={1.65} aria-hidden="true" /><span>{label}</span></SiteLink>
      </GlassPanel>)}
    </div>
  </GlassPanel>
}

function AccountActions({ account }: { account: TradingAccount }) {
  return <PortalMenu label={'Actions for ' + account.reference} className="portal-account-menu" trigger={<Ellipsis size={20} aria-hidden="true" />}>
    <SiteLink href={destinations.accounts.path + '/' + encodeURIComponent(account.id)}>View account details <ArrowRight size={14} aria-hidden="true" /></SiteLink>
    {account.kind === 'live' && account.status === 'active' &&
      <><SiteLink href={destinations.deposit.path + '?accountId=' + encodeURIComponent(account.id)}>Deposit funds <ArrowRight size={14} aria-hidden="true" /></SiteLink>
      <SiteLink href={destinations.withdraw.path + '?accountId=' + encodeURIComponent(account.id)}>Withdraw funds <ArrowRight size={14} aria-hidden="true" /></SiteLink>
      <SiteLink href={destinations.transfer.path + '?accountId=' + encodeURIComponent(account.id)}>Internal transfer <ArrowRight size={14} aria-hidden="true" /></SiteLink></>}
  </PortalMenu>
}

function AccountTable({ items }: { items: readonly TradingAccount[] }) {
  const [kind, setKind] = useState<TradingAccount['kind']>('live')
  const selected = items.filter((account) => account.kind === kind)
  return <>
    <div className="portal-account-tabs" role="group" aria-label="Trading account type">
      <button type="button" aria-pressed={kind === 'live'} onClick={() => setKind('live')}>Live Accounts ({items.filter((item) => item.kind === 'live').length})</button>
      <button type="button" aria-pressed={kind === 'demo'} onClick={() => setKind('demo')}>Demo Accounts ({items.filter((item) => item.kind === 'demo').length})</button>
    </div>
    {selected.length ? <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Trading account table">
      <table role="table">
        <thead role="rowgroup"><tr role="row">{['Account No.', 'Type', 'Platform', 'Balance', 'Equity', 'Leverage', 'Status', 'Actions'].map((heading) => <th role="columnheader" key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody role="rowgroup">{selected.map((account) => <tr role="row" key={account.id} className={featuredAccountBadge(account.name) ? 'portal-featured-account' : undefined}>
          <th role="rowheader" scope="row"><SiteLink href={destinations.accounts.path + '/' + encodeURIComponent(account.id)}>{account.reference}</SiteLink></th>
          <td role="cell" data-column="Type">{account.name} <FeaturedAccountBadge name={account.name} /></td>
          <td role="cell" data-column="Platform">{account.platform}</td>
          <td role="cell" data-column="Balance">{money(account.balance)}</td>
          <td role="cell" data-column="Equity">{money(account.equity)}</td>
          <td role="cell" data-column="Leverage">{account.leverage}</td>
          <td role="cell" data-column="Status"><span className={'portal-account-status portal-status-' + account.status}>{account.status}</span></td>
          <td role="cell"><AccountActions account={account} /></td>
        </tr>)}</tbody>
      </table>
    </div> : <p className="portal-data-state">No {kind} accounts to display.</p>}
  </>
}

function AccountsPanel({ service, userId }: { service: PortalServices['accounts']; userId: string }) {
  const revision = useFundingRevision()
  const load = useCallback((signal: AbortSignal) => service.list(userId, signal), [service, userId])
  const { state, retry } = usePortalResource(load, revision, true)
  return <GlassPanel className="portal-panel portal-accounts" interactive={false}>
    <div className="portal-panel-heading"><h2>My Trading Accounts</h2><SiteLink href={destinations.accounts.path}>View All Accounts <ArrowRight size={15} aria-hidden="true" /></SiteLink></div>
    {state.status === 'success' ? <AccountTable items={state.data.items} /> : <ResourceStatus status={state.status} retry={retry} />}
  </GlassPanel>
}

const transactionTypes = {
  deposit: { icon: ArrowDownLeft, label: 'Deposit' },
  withdrawal: { icon: ArrowUpRight, label: 'Withdrawal' },
  transfer: { icon: ArrowLeftRight, label: 'Internal Transfer' },
}

function TransactionsPanel({ service, userId }: { service: PortalServices['transactions']; userId: string }) {
  const revision = useFinancialRevision()
  const load = useCallback((signal: AbortSignal) => service.recent(userId, signal), [service, userId])
  const { state, retry } = usePortalResource(load, revision, true)
  return <GlassPanel className="portal-panel portal-transactions" interactive={false}>
    <div className="portal-panel-heading"><h2>Recent Transactions</h2><SiteLink href={destinations.transactions.path}>View All <ArrowRight size={15} aria-hidden="true" /></SiteLink></div>
    {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} />
      : state.data.items.length ? <ul>{state.data.items.map((transaction) => {
        const { icon: Icon, label } = transactionTypes[transaction.type]
        const tone = transaction.status !== 'completed' ? 'portal-muted' : transaction.amount.minor < 0 ? 'portal-negative' : 'portal-positive'
        const detail = transaction.type === 'withdrawal' ? destinations.withdraw.path : destinations.deposit.path
        const status = Object.hasOwn(withdrawalLabels, transaction.status)
          ? withdrawalLabels[transaction.status as keyof typeof withdrawalLabels] : transaction.status
        return <li key={transaction.id}>
          <span className={'portal-transaction-icon ' + tone}><Icon size={20} aria-hidden="true" /></span>
          <div>{transaction.reference ? <SiteLink href={transaction.detailPath ?? detail + '/' + transaction.reference}>{label}</SiteLink> : <strong>{label}</strong>}
            <time dateTime={transaction.at}>{transactionDate(transaction.at)}{transaction.reference && ' · ' + status}</time></div>
          <strong className={tone}>{money(transaction.amount, transaction.type !== 'transfer')}</strong>
        </li>
      })}</ul> : <p className="portal-data-state">No recent transactions.</p>}
  </GlassPanel>
}

export function ClientOverview({ session, services }: { session: PortalSession; services: PortalServices }) {
  const userId = session.user.id
  const revision = useFundingRevision()
  const load = useCallback((signal: AbortSignal) => services.dashboard.summary(userId, signal), [services, userId])
  const { state, retry } = usePortalResource(load, revision, true)
  return <div className="portal-overview">
    <Welcome name={session.user.name} />
    {state.status === 'success' ? <FinancialCards summary={state.data} /> : <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={state.status} retry={retry} /></GlassPanel>}
    <div className="portal-overview-grid">
      <PerformancePanel service={services.dashboard} userId={userId} />
      <QuickActions />
      <AccountsPanel service={services.accounts} userId={userId} />
      <TransactionsPanel service={services.transactions} userId={userId} />
    </div>
    <NotificationPreview />
    <VerificationIndicator service={services.verification} userId={userId} />
    <p className="portal-footnote">Demonstration data only. Balances reflect the sample live accounts. All times are in UTC.</p>
  </div>
}
