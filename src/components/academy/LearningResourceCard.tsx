import { learningResources } from '../../data/academy'
import { GlassPanel } from '../ui/GlassPanel'
import { MetallicBadge } from '../ui/MetallicBadge'
import { SiteLink } from '../ui/SiteLink'
import { ArrowUpRight } from 'lucide-react'

export function LearningResourceCard({ resource }: { resource: (typeof learningResources)[number] }) {
  return (
    <GlassPanel className="fx-card academy-resource">
      <div className="academy-resource-top" aria-hidden="true">
        <MetallicBadge>{resource.badge}</MetallicBadge>
        <img {...resource.artwork} alt="" loading="lazy" decoding="async" />
      </div>
      <h3>
        {resource.destination ? (
          <SiteLink className="academy-card-link" href={resource.destination}>
            {resource.title} <ArrowUpRight size={17} aria-hidden="true" />
          </SiteLink>
        ) : resource.title}
      </h3>
      <p>{resource.description}</p>
    </GlassPanel>
  )
}
