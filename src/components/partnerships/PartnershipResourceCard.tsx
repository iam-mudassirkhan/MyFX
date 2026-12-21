import { GlassPanel } from '../ui/GlassPanel'
import { MetallicBadge } from '../ui/MetallicBadge'
import { marketingArtwork, referralArtwork, partnershipResources } from '../../data/partnerships'

type Resource = (typeof partnershipResources)[number]

export function PartnershipResourceCard({ resource }: { resource: Resource }) {
  return (
    <GlassPanel className="fx-card partnership-resource">
      <div className="partnership-resource-top" aria-hidden="true">
        <MetallicBadge>{resource.badge}</MetallicBadge>
        {resource.artwork === 'rings' && (
          <img
            className="partnership-resource-rings"
            {...referralArtwork}
            alt=""
            loading="lazy"
            decoding="async"
          />
        )}
        {resource.artwork === 'marketing' && (
          <img className="partnership-resource-marketing" {...marketingArtwork} alt="" loading="lazy" decoding="async" />
        )}
      </div>
      <h3>{resource.name}</h3>
      <p>{resource.description}</p>
    </GlassPanel>
  )
}
