import { statusLabels } from '../kycConfig'
import type { VerificationStatus } from '../kycDomain'

export function Badge({status}: {status: VerificationStatus}) {
  return <span className={'sa-badge '+(status === 'approved' ? 'positive' : status === 'rejected' || status === 'restricted' ? 'negative' : 'limited')}>{statusLabels[status]}</span>
}
export function Avatar({name}: {name:string}) {
  return <span className="sc-avatar" aria-hidden>{name.trim().split(/\s+/).slice(0,2).map(n => n[0]).join('').toUpperCase()}</span>
}
