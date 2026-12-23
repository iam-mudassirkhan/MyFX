import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronDown } from 'lucide-react'
import { InstrumentHero } from '../components/markets/InstrumentHero'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { academyBooksArtwork } from '../data/academy'
import { tradingTopics } from '../data/tradingBasics'
import { lessonPath } from '../data/academyCourse'
import { academyPath } from '../routing'
import '../styles/instrument.css'
import '../styles/trading-basics.css'

export function TradingBasicsPage() {
  const [activeTopic, setActiveTopic] = useState(tradingTopics[0].id)
  const [guideOpen, setGuideOpen] = useState(false)
  const guideToggle = useRef<HTMLButtonElement>(null)
  const currentTopic = tradingTopics.find((topic) => topic.id === activeTopic) ?? tradingTopics[0]

  useEffect(() => {
    const sections = tradingTopics.map((topic) => document.getElementById(topic.id))
    let frame = 0
    const update = () => {
      frame = 0
      const threshold = Math.min(window.innerHeight * 0.25, 160)
      let current = 0
      sections.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= threshold) current = index
      })
      const page = document.documentElement
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
        current = sections.length - 1
      }
      setActiveTopic(tradingTopics[current].id)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const title = document.title
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const previous = description?.content
    document.title = 'Trading basics | Foxnance Academy'
    if (description) description.content = 'Explore beginner-friendly trading topics, including markets, orders, spreads, margin and risk.'
    return () => {
      document.title = title
      if (description && previous !== undefined) description.content = previous
    }
  }, [])

  return (
    <div className="fx-wrap trading-basics-page">
      <nav aria-label="Breadcrumb" className="basics-breadcrumb">
        <SiteLink href={academyPath}>Academy</SiteLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Trading basics</span>
      </nav>
      <InstrumentHero
        name="Trading basics"
        heading="Learn step by step."
        description="Explore the essential concepts behind trading, one topic at a time."
        breadcrumb="Foxnance Academy"
        artwork={academyBooksArtwork.src}
        artworkWidth={academyBooksArtwork.width}
        artworkHeight={academyBooksArtwork.height}
        alt="Metallic trading books with an engraved candlestick chart"
        accountLink="#topic-guide"
        actionLabel="Explore topics"
      />
      <div className="course-entry">
        <SiteLink className="fx-button fx-primary" href={lessonPath('trading-basics', 1)}>Start chapter lessons</SiteLink>
      </div>
      <div className="basics-layout" id="topic-guide">
        <nav className={'basics-index' + (guideOpen ? ' is-open' : '')} aria-label="Trading basics topics" onKeyDown={(event) => {
          if (event.key === 'Escape' && guideOpen) {
            setGuideOpen(false)
            guideToggle.current?.focus()
          }
        }}>
          <h2><BookOpen size={19} aria-hidden="true" /> Topic guide</h2>
          <button ref={guideToggle} className="basics-guide-toggle" type="button" aria-expanded={guideOpen} aria-controls="basics-topic-list" onClick={() => setGuideOpen(!guideOpen)}>
            <BookOpen size={19} aria-hidden="true" />
            <span><small>Topic guide</small><strong>{currentTopic.title}</strong></span>
            <ChevronDown className="basics-guide-chevron" size={18} aria-hidden="true" />
          </button>
          <ol id="basics-topic-list">
            {tradingTopics.map((topic, index) => (
              <li key={topic.id}>
                <a href={'#' + topic.id} aria-current={activeTopic === topic.id ? 'location' : undefined} onClick={() => setGuideOpen(false)}>
                  <span>{String(index + 1).padStart(2, '0')}</span>{topic.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="basics-topics">
          {tradingTopics.map((topic, index) => (
            <section key={topic.id} id={topic.id} aria-labelledby={topic.id + '-heading'} tabIndex={-1}>
              <GlassPanel className="basics-topic">
                <div className="basics-number">Topic {String(index + 1).padStart(2, '0')}</div>
                <h2 id={topic.id + '-heading'}>{topic.title}</h2>
                <p>{topic.summary}</p>
                <ul>{topic.points.map((point) => <li key={point}>{point}</li>)}</ul>
                {topic.example && <aside className="basics-example"><strong>Illustrative example</strong><p>{topic.example}</p></aside>}
              </GlassPanel>
            </section>
          ))}
          <p className="basics-disclaimer">For educational purposes only. Trading involves risk and these examples do not represent live prices or account terms.</p>
          <div className="basics-sources">
            <span>Further reading</span>
            <a href="https://www.ig.com/en/ig-academy/how-trading-works/buying-and-selling">IG · Buying and selling <ArrowUpRight size={14} aria-hidden="true" /></a>
            <a href="https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-14">Investor.gov · Order types <ArrowUpRight size={14} aria-hidden="true" /></a>
          </div>
          <SiteLink className="fx-button fx-outline basics-back" href={academyPath}><ArrowLeft size={16} aria-hidden="true" /> Back to Academy</SiteLink>
        </div>
      </div>
    </div>
  )
}
