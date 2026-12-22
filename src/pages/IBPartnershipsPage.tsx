import { useEffect, useState } from 'react'
import { InstrumentHero } from '../components/markets/InstrumentHero'
import { PartnershipCard } from '../components/partnerships/PartnershipCard'
import { PartnershipResourceCard } from '../components/partnerships/PartnershipResourceCard'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Modal } from '../components/ui/Modal'
import { Section } from '../components/ui/Section'
import { SiteLink } from '../components/ui/SiteLink'
import {
  partnershipArtwork,
  partnershipIntroduction,
  partnershipResources,
  partnerships,
} from '../data/partnerships'
import '../styles/partnerships.css'

export function IBPartnershipsPage() {
  const [selected, setSelected] = useState<(typeof partnerships)[number] | null>(null)

  useEffect(() => {
    const previousTitle = document.title
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')!
    const previousDescription = description.content
    document.title = 'IB & Partnerships | Foxnance'
    description.content = 'Explore Foxnance introducing broker and affiliate partnership programs. Partnership terms and commission structures are pending final confirmation.'
    return () => {
      document.title = previousTitle
      description.content = previousDescription
    }
  }, [])

  const partnerAction = (
    <SiteLink className="fx-button fx-outline" href="#partnership-resources">
      {partnershipIntroduction.action}
    </SiteLink>
  )

  return (
    <div className="fx-wrap partnership-page">
      <InstrumentHero
        name={partnershipIntroduction.name}
        heading={partnershipIntroduction.heading}
        description={partnershipIntroduction.description}
        breadcrumb="IB & Partnerships"
        artwork={partnershipArtwork.src}
        artworkWidth={partnershipArtwork.width}
        artworkHeight={partnershipArtwork.height}
        artworkSrcSet={partnershipArtwork.srcSet}
        artworkSizes="(max-width: 760px) 230px, 280px"
        alt="Glassy black and red Foxnance fox artwork"
        accountLink="#partnership-resources"
        actionLabel={partnershipIntroduction.action}
      />

      <Section id="choose-partnership" title="Choose your partnership">
        <div className="fx-grid fx-two">
          {partnerships.map((partnership) => (
            <PartnershipCard key={partnership.id} partnership={partnership} onLearnMore={setSelected} />
          ))}
        </div>
      </Section>

      <Section
        id="partnership-resources"
        title="Partnership resources"
        subtitle={partnershipIntroduction.pending}
      >
        <div className="fx-grid fx-three">
          {partnershipResources.map((resource) => (
            <PartnershipResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
      </Section>

      <GlassPanel className="fx-card partnership-banner">
        <h2>Build your network with Foxnance.</h2>
        {partnerAction}
      </GlassPanel>

      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <div className="fx-kicker">Partnership information</div>
          <h2 id="dialog-heading">{selected.name}</h2>
          <p>{selected.description}</p>
          <p>{partnershipIntroduction.pending}</p>
          <p>Registration is not available in this preview.</p>
        </Modal>
      )}
    </div>
  )
}
