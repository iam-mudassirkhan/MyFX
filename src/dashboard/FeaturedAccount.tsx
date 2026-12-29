import { featuredAccountBadge } from './accountFeature'
import './featured-account.css'

export function FeaturedAccountBadge({ name }: { name: string }) {
  const label = featuredAccountBadge(name)
  return label ? <span className="portal-featured-badge">{label}</span> : null
}
