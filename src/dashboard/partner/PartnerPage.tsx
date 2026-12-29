import { useCallback, useState } from 'react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { useCardTilt } from '../../hooks/useCardTilt'
import { destinations as d } from '../navigation'
import { usePortalResource } from '../usePortalResource'
import { ResourceStatus } from '../ResourceStatus'
import type { PartnerService } from './model'
import { Overview } from './Overview'
import { Links, Clients } from './Referrals'
import { Commissions } from './Commissions'
import { Affiliates } from './Network'
import './partner.css'

type Props = { owner: string; service: PartnerService; path: string; reference?: string; revision: number }
export default function PartnerPage({ owner, service, path, reference, revision }: Props) {
  const load = useCallback((signal: AbortSignal) => service.read(owner, signal), [owner, service])
  const { state, retry } = usePortalResource(load, revision)
  const [error, setError] = useState(false)
  const tilt = useCardTilt('.ib-stat')
  if (state.status !== 'success') return <ResourceStatus status={state.status} retry={retry} />
  const data = state.data
  const status = data.profile.status
  const current = Object.values(d).find((x) => x.path === path)!
  return (
    <div ref={tilt} className="accounts-page ib">
      <header className="accounts-page-header">
        <nav className="accounts-breadcrumb">
          <SiteLink href={d.overview.path}>Dashboard</SiteLink> /{' '}
          <SiteLink href={d.partner.path}>IB / Partner</SiteLink>
        </nav>
        <div className="accounts-header-row">
          <h1>{current.label}</h1>
          <span className="ib-note">Simulated partner data · USD</span>
        </div>
      </header>
      {status !== 'Active' ? (
        <GlassPanel className="portal-panel">
          <h2>Partner program · {status}</h2>
          <p>
            {status === 'Not enrolled'
              ? 'Apply to explore referral tools and partner analytics with a sample profile.'
              : status === 'Pending'
                ? 'Your simulated application is awaiting review.'
                : 'Partner tools are unavailable for this profile. Contact support for details.'}
          </p>
          {status === 'Not enrolled' && (
            <button
              className="portal-primary"
              onClick={() => service.apply(owner).then(retry, () => setError(true))}
            >
              Submit sample application
            </button>
          )}
          {error && <p role="alert">Could not submit application.</p>}
        </GlassPanel>
      ) : path === d.referrals.path && !reference ? (
        <Links data={data} create={(name) => service.campaign(owner, name)} />
      ) : path === d.clients.path && !reference ? (
        <Clients data={data} />
      ) : path === d.commissions.path ? (
        <Commissions data={data} reference={reference} />
      ) : path === d.affiliates.path ? (
        <Affiliates data={data} reference={reference} />
      ) : path === d.partner.path && !reference ? (
        <Overview data={data} />
      ) : (
        <p>Record unavailable.</p>
      )}
    </div>
  )
}
