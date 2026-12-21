import { useEffect } from 'react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Section } from '../components/ui/Section'
import { SiteLink } from '../components/ui/SiteLink'
import { webTrader } from '../data/webTrader'
import { useCardTilt } from '../hooks/useCardTilt'
import { accountsPath, compareAccountsPath } from '../routing'
import '../styles/webtrader.css'

export function WebTraderPage() {
  const tilt = useCardTilt('.webtrader-panel')

  useEffect(() => {
    const previousTitle = document.title
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')!
    const previousDescription = description.content
    document.title = 'Foxnance WebTrader | Foxnance'
    description.content = webTrader.description
    return () => {
      document.title = previousTitle
      description.content = previousDescription
    }
  }, [])

  return (
    <div ref={tilt} className="fx-wrap webtrader-page">
      <section className="instrument-hero webtrader-hero" aria-labelledby="webtrader-title">
        <div>
          <div className="fx-kicker">Trading platforms</div>
          <h1 id="webtrader-title">
            {webTrader.name}
            <br />
            <span>{webTrader.heading}</span>
          </h1>
          <p>{webTrader.description}</p>
          <SiteLink className="fx-button fx-primary" href={accountsPath}>
            Explore accounts
          </SiteLink>
        </div>
        <img
          src={webTrader.artwork}
          alt={webTrader.alt}
          width={webTrader.artworkWidth}
          height={webTrader.artworkHeight}
          fetchPriority="high"
        />
      </section>
      <Section
        id="platform-experience"
        title="Platform experience"
        subtitle="Illustrative trading interface concept. Actual trading connectivity is not enabled."
      >
        <GlassPanel className="webtrader-panel">
          <img
            src={webTrader.artwork}
            alt={webTrader.alt}
            width={webTrader.artworkWidth}
            height={webTrader.artworkHeight}
            loading="lazy"
            decoding="async"
          />
          <div className="webtrader-panel-copy">
            <h3>{webTrader.name}</h3>
            <p>{webTrader.description}</p>
            <SiteLink className="fx-button fx-outline" href="#platform-access">
              Platform information
            </SiteLink>
          </div>
        </GlassPanel>
      </Section>
      <Section
        id="platform-access"
        title="Platform access"
        subtitle="Final launch and download options will follow integration."
      >
        <SiteLink className="fx-button fx-outline" href={compareAccountsPath}>
          Compare accounts
        </SiteLink>
      </Section>
    </div>
  )
}
