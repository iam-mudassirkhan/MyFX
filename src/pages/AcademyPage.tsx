import { useEffect } from 'react'
import { InstrumentHero } from '../components/markets/InstrumentHero'
import { LearningResourceCard } from '../components/academy/LearningResourceCard'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Section } from '../components/ui/Section'
import { SiteLink } from '../components/ui/SiteLink'
import { academyBooksArtwork, academyHero, learningResources } from '../data/academy'
import { useCmsContent } from '../content/publicCms'
import { CourseStatus } from '../components/academy/CourseStatus'
import { AcademyAccountPanel } from '../components/academy/AcademyAccountPanel'
import type { OpenPreview } from '../data/homepage'
import '../styles/instrument.css'
import '../styles/academy.css'
import '../styles/academy-course.css'

export function AcademyPage({ onOpenAccount, open }: {
  onOpenAccount: (trigger: HTMLButtonElement) => void
  open: OpenPreview
}) {
  const content=useCmsContent('academy')
  useEffect(() => {
    const title = 'Foxnance Academy | Learn. Trade. Grow.'
    const description = 'Explore Foxnance Academy educational resources covering trading basics, technical analysis, risk management, market terminology, fundamental analysis and market psychology.'
    const previousTitle = document.title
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
    <div className="fx-wrap academy-page">
      <InstrumentHero
        name={academyHero.name}
        heading={academyHero.heading}
        description={content.description}
        breadcrumb="Foxnance Academy"
        artwork={academyHero.artwork.src}
        artworkSrcSet={academyHero.artwork.srcSet}
        artworkSizes="(max-width: 760px) 90vw, (max-width: 1000px) 40vw, 430px"
        artworkWidth={academyHero.artwork.width}
        artworkHeight={academyHero.artwork.height}
        alt="Red and silver Foxnance Academy fox artwork"
        accountLink="#learning-resources"
        actionLabel="Explore learning"
      />
      <Section
        id="learning-resources"
        title="Explore learning resources"
        subtitle="Educational materials, not investment advice."
      >
        <div className="fx-grid fx-three">
          {learningResources.map((resource) => (
            <LearningResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
      </Section>
      <Section id="course-progress" title="Course progress" subtitle="Complete each lesson to unlock the final demo quiz.">
        <CourseStatus />
      </Section>
      <Section
        id="learning-journey"
        title="Your learning journey"
        subtitle="Explore beginner, intermediate and advanced learning resources."
      >
        <GlassPanel className="fx-card academy-journey">
          <div className="academy-journey-copy">
            <img {...academyBooksArtwork} alt="" loading="lazy" decoding="async" />
            <div>
              <h3>Build market knowledge at your own pace.</h3>
              <p>Work through the six chapters and test your knowledge with the final demo quiz.</p>
            </div>
          </div>
          <SiteLink className="fx-button fx-outline" href="#learning-resources">Start learning</SiteLink>
        </GlassPanel>
      </Section>
      <Section id="academy-account" title="Academy account">
        <AcademyAccountPanel onOpenAccount={onOpenAccount} open={open} />
      </Section>
    </div>
  )
}
