import { useCallback, useState, useSyncExternalStore } from 'react'
import { BarChart3, Download, FileText, Landmark, Network, Receipt, Wallet } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalServices } from '../domain'
import { usePortalResource } from '../usePortalResource'
import { useFundingRevision } from '../useAccountRevision'
import { ResourceStatus } from '../ResourceStatus'
import {
  boundary,
  datePreset,
  financialStatuses,
  reportTitles,
  reportTypes,
  type ReportQuery,
  type ReportSnapshot,
  type ReportType,
} from './model'
import './reports.css'

const base = '/client/reports'
const partnerTypes: ReportType[] = ['commissions', 'referrals', 'sub-affiliates']
const icons = [FileText, Receipt, Wallet, Wallet, Landmark, BarChart3, Wallet, Network, Network]
function subscribe(notify: () => void) {
  window.addEventListener('popstate', notify)
  window.addEventListener('foxnance:navigate', notify)
  return () => {
    window.removeEventListener('popstate', notify)
    window.removeEventListener('foxnance:navigate', notify)
  }
}
function initial(type: ReportType): ReportQuery {
  const p = new URLSearchParams(location.search)
  return {
    type,
    account: partnerTypes.includes(type) ? 'partner' : p.get('accountId') || 'all-live',
    from: p.get('from') || '2025-01-01',
    to: p.get('to') || '2026-12-31',
  }
}
function Preview({ data }: { data: ReportSnapshot }) {
  const [page, setPage] = useState(0)
  const size = 10
  return (
    <div className="report-preview">
      <h2>{data.title}</h2>
      <p>
        {data.scope} · {data.from} – {data.to} UTC · {data.currency}
      </p>
      <p>Generated {data.generated}</p>
      <p className="report-notice">{data.notice}</p>
      <dl className="report-summary">
        {data.summary.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
      {data.rows.length ? (
        <>
          <div className="report-table-wrap" role="region" aria-label="Report records" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {data.columns.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.slice(page * size, (page + 1) * size).map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="report-actions">
            <span>
              {page * size + 1}–{Math.min((page + 1) * size, data.rows.length)} of {data.rows.length}
            </span>
            <button className="accounts-secondary" disabled={!page} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <button
              className="accounts-secondary"
              disabled={(page + 1) * size >= data.rows.length}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <p role="status">No records in the selected period.</p>
      )}
    </div>
  )
}
function Workflow({
  type,
  owner,
  services,
  search,
}: {
  type: ReportType
  owner: string
  services: PortalServices
  search: string
}) {
  const [query, setQuery] = useState(() => initial(type))
  const [preset, setPreset] = useState('Custom Date Range')
  const [snapshot, setSnapshot] = useState<ReportSnapshot>()
  const [signature, setSignature] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [download, setDownload] = useState('')
  const [exporting, setExporting] = useState(false)
  const load = useCallback((signal: AbortSignal) => services.accounts.list(owner, signal), [services, owner])
  const accounts = usePortalResource(load, useFundingRevision(), true)
  const partner = partnerTypes.includes(type)
  const dirty = !!snapshot && signature !== JSON.stringify(query)
  function update(changes: Partial<ReportQuery>) {
    setQuery((q) => ({ ...q, ...changes }))
    setError('')
    setDownload('')
  }
  async function generate() {
    if (busy) return
    setError('')
    setDownload('')
    try {
      if (boundary(query.from) >= boundary(query.to, true)) throw Error('End date must follow start date.')
      setBusy(true)
      const result = await services.reports.generate(owner, query, new AbortController().signal)
      setSnapshot(result)
      setSignature(JSON.stringify(query))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Report could not be generated.')
    } finally {
      setBusy(false)
    }
  }
  async function save(kind: 'pdf' | 'csv') {
    if (!snapshot || dirty || exporting) return
    setExporting(true)
    setError('')
    setDownload('')
    try {
      const exp = await import('./export')
      const blob =
        kind === 'pdf'
          ? await exp.pdfReport(snapshot)
          : new Blob([exp.csvReport(snapshot)], { type: 'text/csv;charset=utf-8' })
      exp.downloadReport(blob, snapshot, kind)
      setDownload(kind.toUpperCase() + ' file prepared.')
    } catch {
      setError('Export failed. Please retry.')
    } finally {
      setExporting(false)
    }
  }
  return (
    <>
      <GlassPanel className="portal-panel" interactive={false}>
        <h2>Configure report</h2>
        <div className="report-fields">
          <label>
            Report type
            <select
              value={type}
              onChange={(e) => {
                const next = e.target.value as ReportType
                const url = new URL(base + '/' + next, location.origin)
                url.search = search
                history.pushState(null, '', url)
                window.dispatchEvent(new Event('foxnance:navigate'))
              }}
            >
              {reportTypes.map((t) => (
                <option key={t} value={t}>
                  {reportTitles[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Report scope
            <select
              value={query.account}
              disabled={partner || accounts.state.status !== 'success'}
              onChange={(e) => update({ account: e.target.value })}
            >
              {partner ? (
                <option value="partner">My partner account</option>
              ) : (
                <>
                  <option value="all-live">All live accounts</option>
                  {accounts.state.status === 'success' &&
                    accounts.state.data.items
                      .filter((a) => a.kind === 'live' || ['account-statement', 'trading-performance'].includes(type))
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.reference} · {a.kind}
                        </option>
                      ))}
                </>
              )}
            </select>
          </label>
          <label>
            Date range
            <select
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value)
                if (e.target.value !== 'Custom Date Range') update(datePreset(e.target.value))
              }}
            >
              {[
                'Today',
                'Last 7 Days',
                'This Month',
                'Last Month',
                'Last 3 Months',
                'This Year',
                'Custom Date Range',
              ].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            From (UTC)
            <input
              type="date"
              value={query.from}
              onChange={(e) => {
                setPreset('Custom Date Range')
                update({ from: e.target.value })
              }}
            />
          </label>
          <label>
            To (UTC)
            <input
              type="date"
              value={query.to}
              onChange={(e) => {
                setPreset('Custom Date Range')
                update({ to: e.target.value })
              }}
            />
          </label>
          {['commissions', 'transactions', 'account-statement', 'deposits', 'withdrawals', 'transfers'].includes(
            type,
          ) && (
            <label>
              Status
              <select value={query.status || ''} onChange={(e) => update({ status: e.target.value })}>
                <option value="">All statuses</option>
                {(type === 'commissions'
                  ? ['Pending', 'Approved', 'Paid', 'Rejected']
                  : ['transactions', 'account-statement', 'deposits', 'withdrawals', 'transfers'].includes(type)
                    ? financialStatuses
                    : []
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          )}
          {['commissions', 'referrals'].includes(type) && (
            <label>
              Category or campaign
              <input
                value={query.category || ''}
                placeholder="Optional"
                onChange={(e) => update({ category: e.target.value })}
              />
            </label>
          )}
          {type === 'commissions' && (
            <label>
              Masked client reference
              <input
                value={query.reference || ''}
                placeholder="Optional"
                onChange={(e) => update({ reference: e.target.value })}
              />
            </label>
          )}
        </div>
        {accounts.state.status === 'error' && <ResourceStatus status="error" retry={accounts.retry} />}
        <button className="portal-primary" disabled={busy || accounts.state.status !== 'success'} onClick={generate}>
          {busy ? 'Generating…' : 'Preview report'}
        </button>
        {error && <p role="alert">{error}</p>}
      </GlassPanel>
      {snapshot && (
        <GlassPanel className="portal-panel" interactive={false}>
          {dirty && <p role="status">Filters changed. Generate a new preview before downloading.</p>}
          <Preview key={snapshot.generated} data={snapshot} />
          <div className="report-actions">
            <button className="portal-primary" disabled={dirty || exporting} onClick={() => save('pdf')}>
              <Download size={16} /> Download PDF
            </button>
            <button className="accounts-secondary" disabled={dirty || exporting} onClick={() => save('csv')}>
              <Download size={16} /> Download CSV
            </button>
          </div>
          <p role="status">{exporting ? 'Preparing file…' : download}</p>
        </GlassPanel>
      )}
    </>
  )
}
export default function ReportsPage({
  path,
  owner,
  services,
}: {
  path: string
  owner: string
  services: PortalServices
}) {
  const search = useSyncExternalStore(subscribe, () => location.search)
  const segment = path.slice(base.length + 1)
  const type = reportTypes.find((t) => t === segment) ?? 'account-statement'
  if (segment && !reportTypes.some((t) => t === segment))
    return (
      <p role="alert">
        Report unavailable. <SiteLink href={base}>Reports overview</SiteLink>
      </p>
    )
  return (
    <div className="accounts-page reports-page">
      <header className="accounts-page-header">
        <nav className="accounts-breadcrumb">
          <SiteLink href="/client/dashboard">Dashboard</SiteLink> / <SiteLink href={base}>Reports</SiteLink>
        </nav>
        <h1>Reports &amp; Statements</h1>
        <p>Review and export your simulated account, financial and partner activity.</p>
      </header>
      <p className="report-notice">
        Demo environment · All dates use UTC. Reports are not official financial statements.
      </p>
      <section className="report-categories" aria-label="Report categories">
        {reportTypes.map((t, i) => {
          const Icon = icons[i]
          return (
            <GlassPanel key={t} className={'report-category-panel' + (type === t ? ' selected' : '')}>
              <SiteLink
                className="report-category"
                aria-current={type === t ? 'page' : undefined}
                href={base + '/' + t}
              >
                <Icon size={19} aria-hidden="true" />
                {reportTitles[t]}
              </SiteLink>
            </GlassPanel>
          )
        })}
      </section>
      <Workflow key={type + search} type={type} owner={owner} services={services} search={search} />
    </div>
  )
}
