import { useState } from 'react'
import {
  ArrowUpRight,
  Wallet,
  Clock3,
  CheckCheck,
  Coins,
  Users,
  Network,
  UserCheck,
  Link2,
  type LucideIcon,
} from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { Chart } from '../PerformancePanel'
import { money, transactionDate } from '../format'
import { destinations as d } from '../navigation'
import { trend, totals, usd, type Snapshot } from './model'

type Metric = [string, string | number, LucideIcon, string]
export function Metrics({ items }: { items: Metric[] }) {
  return (
    <div className="ib-metrics">
      {items.map(([label, value, Icon, href]) => (
        <SiteLink key={label} href={href}>
          <GlassPanel className="portal-stat glass-panel--raised ib-stat">
            <span className="portal-stat-icon">
              <Icon size={22} />
            </span>
            <dl>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </dl>
          </GlassPanel>
        </SiteLink>
      ))}
    </div>
  )
}
export function Earnings({ data }: { data: Snapshot }) {
  const sum = totals(data.commissions)
  return (
    <>
      <Metrics
        items={(
          [
            ['Total earned', sum.earned, Coins],
            ['Pending review', sum.Pending, Clock3],
            ['Approved · unpaid', sum.Approved, CheckCheck],
            ['Paid', sum.Paid, Wallet],
          ] as [string, number, LucideIcon][]
        ).map(([label, n, icon]) => [label, money(usd(n)), icon, d.commissions.path])}
      />
      <p>Total earned includes approved and paid commissions only. Payouts are unavailable in this simulation.</p>
    </>
  )
}
function Performance({ data }: { data: Snapshot }) {
  const [days, setDays] = useState(30)
  const points = trend(data.commissions, days)
  const total = points.reduce((a, b) => a + b.equity.minor, 0)
  return (
    <GlassPanel className="portal-panel" interactive={false}>
      <div className="ib-row">
        <h2>Commission performance</h2>
        <div className="portal-range">
          {[7, 30, 90, 180, 365].map((n) => (
            <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>
              {n === 365 ? '1Y' : n + 'D'}
            </button>
          ))}
        </div>
      </div>
      <p>
        {money(usd(total))} approved over {days} days · Daily USD through 28 Dec 2026
      </p>
      {total ? (
        <Chart
          key={days}
          zeroBased
          label="Sample daily commissions approved"
          points={points}
          range={days + ' days'}
        />
      ) : (
        <p>No approvals in this period.</p>
      )}
    </GlassPanel>
  )
}
export function Overview({ data }: { data: Snapshot }) {
  const { profile, clients, network, activity } = data
  const funded = clients.filter((c) => c.funded).length
  return (
    <>
      <GlassPanel className="portal-panel ib-hero ib-row">
        <div>
          <span className="ib-kicker">
            {profile.id} · {profile.status}
          </span>
          <h2>Welcome back, {profile.name}</h2>
          <p>Track your referrals, partner network and commissions.</p>
        </div>
        <SiteLink className="portal-primary" href={d.referrals.path}>
          <Link2 size={16} />
          Referral Links
        </SiteLink>
      </GlassPanel>
      <Earnings data={data} />
      <SiteLink className="accounts-secondary" href="/client/reports/commissions">Commission report</SiteLink>
      <div className="portal-overview-grid">
        <Performance data={data} />
        <GlassPanel className="portal-panel" interactive={false}>
          <h2>Referral performance</h2>
          {(
            [
              ['Registrations', clients.length, Users],
              ['Verified clients', clients.filter((c) => c.verified).length, UserCheck],
              ['Funded clients', funded, Wallet],
              ['Active clients', clients.filter((c) => c.active).length, CheckCheck],
              ['Sub-affiliates', network.length, Network],
            ] as [string, number, LucideIcon][]
          ).map(([label, count, Icon]) => (
            <SiteLink key={label} className="ib-item" href={Icon === Network ? d.affiliates.path : d.clients.path}>
              <Icon size={17} />
              {label}
              <b>{count}</b>
              <ArrowUpRight size={15} />
            </SiteLink>
          ))}
          <p>
            {clients.length
              ? Math.round((funded * 100) / clients.length) + '% of registrations funded'
              : 'No registrations yet'}
          </p>
        </GlassPanel>
      </div>
      <GlassPanel className="portal-panel" interactive={false}>
        <h2>Recent partner activity</h2>
        {activity.map((a) => (
          <SiteLink className="ib-item" key={a.id} href={a.href!}>
            <ArrowUpRight size={16} />
            <span>
              {a.title} · {a.description}
            </span>
            <small>{transactionDate(a.at)}</small>
          </SiteLink>
        ))}
      </GlassPanel>
    </>
  )
}
