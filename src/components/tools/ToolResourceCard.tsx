import { toolArtwork, type ToolResource } from '../../data/toolResources'
import { SiteLink } from '../ui/SiteLink'

export function ToolResourceCard({ resource, onPreview }: { resource: ToolResource; onPreview: (resource: ToolResource) => void }) {
  const artwork = toolArtwork(resource.art)
  return (
    <article className="fx-card tool-resource-card">
      <img {...artwork} alt="" loading="lazy" decoding="async" />
      <h3>
        {resource.path ? (
          <SiteLink className="tool-card-action" href={resource.path}>{resource.title}</SiteLink>
        ) : (
          <button className="tool-card-action" onClick={() => onPreview(resource)}>{resource.title}</button>
        )}
      </h3>
      <p>{resource.description}</p>
    </article>
  )
}
