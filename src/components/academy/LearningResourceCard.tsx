import { learningResources } from '../../data/academy'
import { GlassPanel } from '../ui/GlassPanel'
import { MetallicBadge } from '../ui/MetallicBadge'

export function LearningResourceCard({ resource }: { resource: (typeof learningResources)[number] }) {
  return (
    <GlassPanel className="fx-card academy-resource">
      <div className="academy-resource-top" aria-hidden="true">
        <MetallicBadge>{resource.badge}</MetallicBadge>
        {resource.artwork && (
          <img {...resource.artwork} alt="" loading="lazy" decoding="async" />
        )}
      </div>
      <h3>{resource.title}</h3>
      <p>{resource.description}</p>
    </GlassPanel>
  )
}
