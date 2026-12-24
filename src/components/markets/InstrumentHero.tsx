import { SiteLink } from '../ui/SiteLink'
import type { ReactNode } from 'react'

interface Props {
  name: string
  heading: string
  description: string
  artwork: string
  fallback?: string
  alt: string
  accountLink?: string
  breadcrumb?: string
  actionLabel?: string
  artworkWidth?: number
  artworkHeight?: number
  artworkSrcSet?: string
  artworkSizes?: string
  artworkVisual?: ReactNode
}

export function InstrumentHero({
  name,
  heading,
  description,
  artwork,
  fallback,
  alt,
  accountLink,
  breadcrumb,
  actionLabel = 'Explore accounts',
  artworkWidth = 586,
  artworkHeight = 370,
  artworkSrcSet,
  artworkSizes,
  artworkVisual,
}: Props) {
  return (
    <section className="instrument-hero" aria-labelledby="instrument-title">
      <div>
        {breadcrumb ? (
          <div className="fx-kicker">{breadcrumb}</div>
        ) : (
          <nav aria-label="Breadcrumb" className="fx-kicker">
            <SiteLink href="/#markets">Markets</SiteLink>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{name}</span>
          </nav>
        )}
        <h1 id="instrument-title">
          {name}
          {heading && <><br /><span>{heading}</span></>}
        </h1>
        <p>{description}</p>
        {accountLink && (
          <SiteLink className="fx-button fx-primary" href={accountLink}>
            {actionLabel}
          </SiteLink>
        )}
      </div>
      {artworkVisual ?? <img
        src={artwork}
        srcSet={artworkSrcSet}
        sizes={artworkSizes}
        alt={alt}
        width={artworkWidth}
        height={artworkHeight}
        fetchPriority="high"
        onError={({ currentTarget }) => {
          if (fallback && currentTarget.getAttribute('src') !== fallback)
            currentTarget.src = fallback
        }}
      />}
    </section>
  )
}
