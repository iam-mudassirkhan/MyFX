import { useEffect, type ReactNode } from 'react'
import { InstrumentHero } from '../markets/InstrumentHero'
import { companyHeroes } from '../../data/company'
import { DottedGlobe } from './DottedGlobe'
import '../../styles/instrument.css'
import '../../styles/company.css'

type Hero = (typeof companyHeroes)[keyof typeof companyHeroes]

export function CompanyPageLayout({ hero, title, children }: {
  hero: Hero
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    const previousTitle = document.title
    const pageTitle = title + ' | Foxnance'
    const metadata = [
      ['meta[name="description"]', hero.description],
      ['meta[property="og:title"]', pageTitle],
      ['meta[property="og:description"]', hero.description],
    ].flatMap(([selector, content]) => {
      const element = document.querySelector<HTMLMetaElement>(selector)
      if (!element) return []
      const previous = element.content
      element.content = content
      return [{ element, previous }]
    })
    document.title = pageTitle
    return () => {
      document.title = previousTitle
      for (const { element, previous } of metadata) element.content = previous
    }
  }, [title, hero.description])

  return (
    <div className="fx-wrap company-page">
      <InstrumentHero
        name={hero.name}
        heading={hero.heading}
        breadcrumb={hero.breadcrumb}
        description={hero.description}
        artwork={'/foxnance/company-art/' + hero.art + '.webp'}
        artworkWidth={1000}
        artworkHeight={1000}
        alt={hero.alt}
        artworkVisual={hero.art === 'about-hero' ? <DottedGlobe /> : undefined}
        accountLink={'action' in hero ? hero.action.href : undefined}
        actionLabel={'action' in hero ? hero.action.label : undefined}
      />
      {children}
    </div>
  )
}
