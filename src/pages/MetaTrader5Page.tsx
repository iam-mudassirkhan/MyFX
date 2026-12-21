import { useEffect } from 'react'
import { InstrumentHero } from '../components/markets/InstrumentHero'
import { PlatformExperienceCard } from '../components/platforms/PlatformExperienceCard'
import { Section } from '../components/ui/Section'
import { SiteLink } from '../components/ui/SiteLink'
import { metaTrader5, platformAccess } from '../data/tradingPlatforms'
import { compareAccountsPath } from '../routing'
import '../styles/instrument.css'
import '../styles/platforms.css'

export function MetaTrader5Page() {
  useEffect(() => {
    const previousTitle = document.title
    const title = 'MetaTrader 5 | Foxnance'
    const description = 'Explore the Foxnance MetaTrader 5 platform concept, desktop and mobile access, charting and analysis. Trading connectivity is pending integration.'
    const metadata = [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', description],
    ].map(([selector, content]) => {
      const element = document.querySelector<HTMLMetaElement>(selector)!
      const previous = element.content
      element.content = content
      return { element, previous }
    })
    document.title = title
    return () => {
      document.title = previousTitle
      for (const { element, previous } of metadata) element.content = previous
    }
  }, [])

  return (
    <div className="fx-wrap instrument-page platform-page">
      <InstrumentHero
        {...metaTrader5}
        breadcrumb="Trading platforms"
        alt={metaTrader5.artworkAlt}
        accountLink={platformAccess.accountsLink}
      />
      <Section
        id="platform-experience"
        title="Platform experience"
        subtitle="Illustrative trading interface concept. Actual trading connectivity is not enabled."
      >
        <PlatformExperienceCard platform={metaTrader5} />
      </Section>
      <Section id="platform-access" title={platformAccess.title} subtitle={platformAccess.description}>
        <SiteLink className="fx-button fx-outline" href={compareAccountsPath}>
          Compare accounts
        </SiteLink>
      </Section>
    </div>
  )
}
