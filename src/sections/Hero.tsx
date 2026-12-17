import { useLayoutEffect, useRef } from 'react'
import { ArrowDown, LayoutGrid } from 'lucide-react'
import gsap from 'gsap'
import hero from '../assets/hero.webp'
import type { OpenDialog } from '../types/markets'

export function Hero({ open }: { open: OpenDialog }) {
  const section = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    mm.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        gsap.from('.reveal', {
          y: 16,
          opacity: 0,
          duration: 0.64,
          stagger: 0.085,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        })
        gsap.from('.hero-image', {
          scale: 1.045,
          opacity: 0.45,
          duration: 1.45,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        })
      },
      section,
    )
    return () => mm.revert()
  }, [])
  return (
    <section className="hero" ref={section} aria-labelledby="main-title">
      <img className="hero-image" src={hero} alt="" fetchPriority="high" />
      <div className="wrap relative">
        <div className="eyebrow reveal">Markets</div>
        <h1 id="main-title">
          <span className="block reveal">Global markets.</span>
          <span className="block reveal">
            One platform<span className="period">.</span>
          </span>
        </h1>
        <p className="reveal">
          Explore forex, commodities, precious metals, indices, shares and crypto in one place.
        </p>
        <div className="hero-actions flex items-center reveal">
          <a className="btn primary" href="#markets">
            Explore Markets <ArrowDown size={17} />
          </a>
          <button className="btn outline-btn" onClick={() => open({ type: 'instruments' })}>
            <LayoutGrid size={16} /> Browse Instruments
          </button>
        </div>
      </div>
    </section>
  )
}
