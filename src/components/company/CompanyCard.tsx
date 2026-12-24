import { SiteLink } from '../ui/SiteLink'

export function CompanyCard({ title, description, art, compact = false, href }: {
  title: string
  description: string
  art: string
  compact?: boolean
  href?: string
}) {
  return (
    <article className={'fx-card company-card' + (compact ? ' company-card-compact' : '')}>
      <img
        src={'/foxnance/company-art/' + art + '.webp'}
        alt=""
        loading="lazy"
        decoding="async"
      />
      <div>
        <h3>{href ? <SiteLink className="company-policy-link" href={href}>{title}</SiteLink> : title}</h3>
        <p>{description}</p>
      </div>
    </article>
  )
}
