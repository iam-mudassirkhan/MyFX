import { SiteLink } from '../ui/SiteLink'

interface Props {
  name: string
  heading: string
  description: string
  artwork: string
  fallback?: string
  alt: string
  accountLink: string
}

export function InstrumentHero({
  name,
  heading,
  description,
  artwork,
  fallback,
  alt,
  accountLink,
}: Props) {
  return (
    <section className="instrument-hero" aria-labelledby="instrument-title">
      <div>
        <nav aria-label="Breadcrumb" className="fx-kicker">
          <SiteLink href="/#markets">Markets</SiteLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{name}</span>
        </nav>
        <h1 id="instrument-title">
          {name}
          <br />
          <span>{heading}</span>
        </h1>
        <p>{description}</p>
        <SiteLink className="fx-button fx-primary" href={accountLink}>
          Explore accounts
        </SiteLink>
      </div>
      <img
        src={artwork}
        alt={alt}
        width="586"
        height="370"
        fetchPriority="high"
        onError={({ currentTarget }) => {
          if (fallback && currentTarget.getAttribute('src') !== fallback)
            currentTarget.src = fallback
        }}
      />
    </section>
  )
}
