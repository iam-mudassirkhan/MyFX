import { useCallback } from 'react'
import { ArrowRight } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import type { VerificationService } from './kycDomain'
import { statusGuidance, statusIcons } from './kycPresentation'
import { statusLabels } from './kycConfig'
import { destinations } from './navigation'
import { usePortalResource } from './usePortalResource'
import { useVerificationRevision } from './useAccountRevision'
import { ResourceStatus } from './ResourceStatus'

export function VerificationIndicator({ service, userId }: { service: VerificationService; userId: string }) {
  const revision = useVerificationRevision()
  const load = useCallback((signal: AbortSignal) => service.current(userId, signal), [service, userId])
  const { state, retry } = usePortalResource(load, revision, true)
  if (state.status !== 'success') return <GlassPanel className="portal-panel" interactive={false}><ResourceStatus status={state.status} retry={retry} /></GlassPanel>
  const status = state.data.status
  const Icon = statusIcons[status]
  return <GlassPanel className="portal-panel verification-indicator" interactive={false}>
    <Icon size={23} aria-hidden="true" />
    <div><strong>Identity Verification · {statusLabels[status]}</strong><p>{statusGuidance[status]}</p></div>
    <SiteLink className="accounts-secondary" href={destinations.kyc.path}>View verification <ArrowRight size={15} aria-hidden="true" /></SiteLink>
  </GlassPanel>
}
