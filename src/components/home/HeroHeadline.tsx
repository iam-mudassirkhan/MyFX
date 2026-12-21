import { useEffect, useState } from 'react'
import { heroHeadlines } from '../../data/homepage'

const rotationInterval = 5000

export function HeroHeadline() {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((previous) => (previous + 1) % heroHeadlines.length)
    }, rotationInterval)

    return () => window.clearInterval(timer)
  }, [])

  return (
    <>
      <div className="fx-hero-eyebrow">
        <div className="fx-kicker">Beyond expectations</div>
      </div>
      <h1 id="main-title">
        <span className="fx-headline-lines">
          {heroHeadlines.map(({ title, accent }, lineIndex) => (
            <span key={title} aria-hidden={lineIndex !== index}>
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
