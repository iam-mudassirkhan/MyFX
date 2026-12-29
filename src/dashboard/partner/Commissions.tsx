import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { destinations as d } from '../navigation'
import { money, transactionDate } from '../format'
import type { Snapshot } from './model'
import { Badge, Directory } from './Directory'
import { CopyAction } from './Referrals'
import { Earnings } from './Overview'

export function Commissions({ data, reference }: { data: Snapshot; reference?: string }) {
  const path = d.commissions.path
  if (reference) {
    const c = data.commissions.find((r) => r.id === reference)
    return (
      <>
        <SiteLink className="accounts-back" href={path}>
          ← Commission History
        </SiteLink>
        {!c ? (
          <p role="alert">Commission unavailable.</p>
        ) : (
          <GlassPanel className="portal-panel" interactive={false}>
            <div className="ib-row">
              <h2>
                {c.id} · {money(c.amount)} USD
              </h2>
              <CopyAction label="Copy reference" value={c.id} />
            </div>
            <p>
              {c.category} · {c.client}
            </p>
            <Badge value={c.status} />
            {c.status === 'Rejected' && (
              <p>Excluded from earnings. No review reason was recorded in this sample.</p>
            )}
            <h3>Status history</h3>
            {c.history.map((e) => (
              <div className="ib-item" key={e.status}>
                {e.status === 'Pending' ? 'Recorded · Pending' : e.status}
                <small>{transactionDate(e.at)}</small>
              </div>
            ))}
          </GlassPanel>
        )}
      </>
    )
  }
  return (
    <>
      <Earnings data={data} />
      <SiteLink className="accounts-secondary" href="/client/reports/commissions">Preview commission report</SiteLink>
      <Directory
        title="Commission records"
        columns={['Reference', 'Recorded', 'Category', 'Client', 'Amount (USD)', 'Status']}
        rows={data.commissions.map((c) => ({
          ...c,
          amount: c.amount.minor,
          search: c.client + ' ' + c.category,
          cells: [
            <SiteLink href={path + '/' + c.id}>{c.id}</SiteLink>,
            c.date.slice(0, 10),
            c.category,
            c.client,
            money(c.amount),
            <Badge value={c.status} />,
          ],
        }))}
      />
    </>
  )
}
