import { GlassPanel } from '../ui/GlassPanel'
import { partnershipResources } from '../../data/partnerships'

type Resource = (typeof partnershipResources)[number]

export function PartnershipResourceCard({ resource }: { resource: Resource }) {
  return (
    <GlassPanel className="fx-card partnership-resource">
      <div className="partnership-resource-top" aria-hidden="true">
        <img {...resource.artwork} alt="" loading="lazy" decoding="async" />
      </div>
      <h3>{resource.name}</h3>
      <p>{resource.description}</p>
    </GlassPanel>
  )
}
