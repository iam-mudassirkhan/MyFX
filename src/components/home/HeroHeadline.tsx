import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { heroHeadlines } from '../../data/homepage'

const rotationInterval = 5000

export function HeroHeadline() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncPreference = () => setReducedMotion(preference.matches)

    preference.addEventListener('change', syncPreference)
    return () => preference.removeEventListener('change', syncPreference)
  }, [])

  useEffect(() => {
    if (paused || reducedMotion) return

    const timer = window.setInterval(() => {
      setIndex((previous) => (previous + 1) % heroHeadlines.length)
    }, rotationInterval)

    return () => window.clearInterval(timer)
  }, [paused, reducedMotion])

  const activeIndex = reducedMotion ? 0 : index

  return (
    <>
      <div className="fx-hero-eyebrow">
        <div className="fx-kicker">Beyond expectations</div>
        {!reducedMotion && (
          <button
            className="fx-headline-control"
            type="button"
            aria-label={paused ? 'Resume headline rotation' : 'Pause headline rotation'}
            onClick={() => setPaused((previous) => !previous)}
          >
            {paused ? (
              <Play size={14} aria-hidden="true" />
            ) : (
              <Pause size={14} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      <h1 id="main-title">
        <span className="fx-headline-lines">
          {heroHeadlines.map(({ title, accent }, lineIndex) => (
            <span key={title} aria-hidden={lineIndex !== activeIndex}>
              {title}
              <br />
              <span className="fx-headline-accent">{accent}</span>
            </span>
          ))}
        </span>
      </h1>
    </>
  )
}
