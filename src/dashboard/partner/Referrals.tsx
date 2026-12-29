import { useState } from 'react'
import { Copy, Share2, Plus } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { destinations as d } from '../navigation'
import { money } from '../format'
import { totals, usd, type Snapshot } from './model'
import { Badge, Directory } from './Directory'

export function CopyAction({ value, label, share = false }: { value: string; label: string; share?: boolean }) {
  const [feedback, set] = useState('')
  async function run() {
    set('')
    if (share && navigator.share) {
      try {
        await navigator.share({ text: value })
        return
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(value)
      set(share ? 'Link copied for sharing.' : 'Copied.')
    } catch {
      set('Select and copy the displayed text manually.')
    }
  }
  return (
    <span className="ib-row">
      <button className="accounts-secondary" onClick={run}>
        {share ? <Share2 size={15} /> : <Copy size={15} />}
        {label}
      </button>
      <small role="status">{feedback}</small>
    </span>
  )
}
export function Links({ data, create }: { data: Snapshot; create: (name: string) => Promise<void> }) {
  const [error, set] = useState('')
  const [busy, pending] = useState(false)
  return (
    <>
      <GlassPanel className="portal-panel ib-hero">
        <div className="ib-row">
          <h2>Referral code · {data.profile.code}</h2>
          <CopyAction value={data.profile.code} label="Copy code" />
        </div>
        <p>Sample links only. They cannot register clients or track visits.</p>
        <SiteLink className="accounts-back" href={d.clients.path}>
          View {data.clients.length} referred clients →
        </SiteLink>
      </GlassPanel>
      <GlassPanel className="portal-panel" interactive={false}>
        <h2>Create a campaign</h2>
        <form
          className="ib-filters"
          onSubmit={async (e) => {
            e.preventDefault()
            if (busy) return
            const name = String(new FormData(e.currentTarget).get('campaign'))
            pending(true)
            try {
              await create(name)
            } catch (e) {
              set(e instanceof Error ? e.message : 'Could not save campaign.')
              pending(false)
            }
          }}
        >
          <label>
            Campaign name
            <input name="campaign" required minLength={2} maxLength={36} placeholder="e.g. Winter webinar" />
          </label>
          <button className="portal-primary" disabled={busy}>
            <Plus size={16} />
            Create demo link
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
      </GlassPanel>
      {data.links.map((link) => (
        <GlassPanel key={link.id} className="portal-panel" interactive={false}>
          <div className="ib-row">
            <h2>{link.name}</h2>
            <Badge value={link.active ? 'Active' : 'Inactive'} />
          </div>
          <p>
            {link.created.slice(0, 10)} · {data.clients.filter((c) => c.campaign === link.id).length} registrations
          </p>
          <code>{link.url}</code>
          <div className="ib-actions">
            <CopyAction label="Copy link" value={link.url} />
            <CopyAction label="Share" value={link.url} share />
          </div>
        </GlassPanel>
      ))}
    </>
  )
}
export function Clients({ data }: { data: Snapshot }) {
  return (
    <>
      <div className="ib-row">
        <p>Direct registrations only · Masked references · Earned amounts in USD</p>
        <SiteLink className="accounts-secondary" href={d.referrals.path}>
          Referral Links
        </SiteLink>
      </div>
      <Directory
        title="Attributed registrations"
        columns={['Client', 'Registered', 'Campaign', 'Verification', 'Funded', 'Status', 'Earned']}
        rows={data.clients.map((c) => {
          const amount = totals(data.commissions.filter((r) => r.client === c.id)).earned
          const status = c.active ? 'Active' : 'Inactive'
          return {
            ...c,
            amount,
            status,
            search: c.campaign,
            cells: [
              c.id,
              c.date.slice(0, 10),
              c.campaign,
              c.verified ? 'Verified' : 'Pending',
              c.funded ? 'Yes' : 'No',
              <Badge value={status} />,
              money(usd(amount)),
            ],
          }
        })}
      />
    </>
  )
}
