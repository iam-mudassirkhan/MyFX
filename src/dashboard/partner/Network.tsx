import { Network, Users, UserCheck, Clock3 } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { destinations as d } from '../navigation'
import type { Snapshot } from './model'
import { Badge, Directory } from './Directory'
import { Metrics } from './Overview'

export function Affiliates({ data, reference }: { data: Snapshot; reference?: string }) {
  const path = d.affiliates.path
  const rows = data.network
  if (reference) {
    const a = rows.find((r) => r.id === reference)
    return (
      <>
        <SiteLink className="accounts-back" href={path}>
          ← Sub-Affiliates
        </SiteLink>
        {a ? (
          <GlassPanel className="portal-panel ib-hero">
            <div className="ib-row">
              <h2>
                {a.name} · {a.id}
              </h2>
              <Badge value={a.status} />
            </div>
            <p>
              {a.parent} → {a.id} · Direct relationship
            </p>
            <div className="ib-item">
              Enrolled<b>{a.date.slice(0, 10)}</b>
            </div>
            <div className="ib-item">
              Network registrations<b>{a.referrals}</b>
            </div>
            <p>Commission attribution is unavailable for this relationship.</p>
          </GlassPanel>
        ) : (
          <p role="alert">Partner unavailable.</p>
        )}
      </>
    )
  }
  const active = rows.filter((a) => a.status === 'Active').length
  return (
    <>
      <Metrics
        items={[
          ['Direct partners', rows.length, Network, path],
          ['Active', active, UserCheck, path],
          ['Pending', rows.length - active, Clock3, path],
          ['Network referrals', rows.reduce((n, a) => n + a.referrals, 0), Users, path],
        ]}
      />
      <p>
        {data.profile.id} · Direct partners only. Network registrations exclude your personal referrals. No network
        commissions are attributed in this simulation.
      </p>
      <Directory
        title="Partner network"
        columns={['Partner ID', 'Partner', 'Enrolled', 'Status', 'Referrals']}
        rows={rows.map((a) => ({
          ...a,
          search: a.name,
          cells: [
            <SiteLink href={path + '/' + a.id}>{a.id}</SiteLink>,
            a.name,
            a.date.slice(0, 10),
            <Badge value={a.status} />,
            a.referrals,
          ],
        }))}
      />
    </>
  )
}
