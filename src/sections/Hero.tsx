import { useRef } from 'react'
import { ArrowRight, ChartNoAxesColumnIncreasing, Layers3 } from 'lucide-react'
import { useFoxLighting } from '../hooks/useFoxLighting'
import { FoxArtwork } from '../components/ui/FoxArtwork'
import type { OpenDialog } from '../types/markets'

export function Hero({ open }: { open: OpenDialog }) {
  const section = useRef<HTMLElement>(null)
  useFoxLighting(section)
  return (
    <section className="hero" ref={section} aria-labelledby="main-title">
      <div className="studio" aria-hidden="true" />
      <FoxArtwork />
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
