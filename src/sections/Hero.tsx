import { useLayoutEffect, useRef } from 'react'
import { ArrowRight, ChartNoAxesColumnIncreasing, Layers3 } from 'lucide-react'
import gsap from 'gsap'
import fox from '../assets/fox.jpeg'
import type { OpenDialog } from '../types/markets'

export function Hero({ open }: { open: OpenDialog }) {
  const section = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const hero = section.current!
    const mm = gsap.matchMedia()
    mm.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        // Move the studio light across the existing facets without moving the sculpture.
        const light = hero.querySelector<HTMLElement>('.fox-light')!
        const rig = hero.querySelector<HTMLElement>('.studio')!
        const sweep = gsap.fromTo(
          light,
          { maskPosition: '100% 50%' },
          {
            maskPosition: '0% 50%',
            ease: 'sine.inOut',
            duration: 1.9,
            paused: true,
          },
        )
        const start = () => sweep.play()
        const image = hero.querySelector('img')!
        if (image.complete) start()
        else image.addEventListener('load', start, { once: true })
        const track = gsap.quickTo(rig, 'xPercent', { duration: 0.8, ease: 'power2.out' })
        const move = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return
          const box = hero.getBoundingClientRect()
          track(((e.clientX - box.left) / box.width - 0.5) * 3)
        }
        const reset = () => track(0)
        hero.addEventListener('pointermove', move)
        hero.addEventListener('pointerleave', reset)
        return () => {
          image.removeEventListener('load', start)
          hero.removeEventListener('pointermove', move)
          hero.removeEventListener('pointerleave', reset)
        }
      },
      section,
    )
    return () => mm.revert()
  }, [])
  return (
    <section className="hero" ref={section} aria-labelledby="main-title">
      <div className="studio" aria-hidden="true" />
      <div className="fox" aria-hidden="true">
        <img
          className="hero-image"
          src={fox}
          width={1199}
          height={1312}
          alt=""
          fetchPriority="high"
        />
        <span className="fox-light" />
      </div>
      <div className="wrap relative">
        <nav aria-label="Breadcrumb" className="crumb">
          <a href="#top">Home</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Markets</span>
        </nav>
        <h1 id="main-title">
          <span>GLOBAL MARKETS.</span> <span>INFINITE POSSIBILITIES.</span>
        </h1>
        <p>Explore forex, commodities, precious metals, indices, shares and crypto in one place.</p>
        <div className="hero-actions flex items-center">
          <a className="btn glass-action" href="#markets">
            <ChartNoAxesColumnIncreasing size={20} /> Explore Markets{' '}
            <span>
              <ArrowRight size={18} />
            </span>
          </a>
          <button className="btn glass-action" onClick={() => open({ type: 'instruments' })}>
            <Layers3 size={19} /> Browse Instruments{' '}
            <span>
              <ArrowRight size={18} />
            </span>
          </button>
        </div>
      </div>
    </section>
  )
}
