import { HeroHeadline } from '../components/home/HeroHeadline'
import { HeroImage } from '../components/home/HeroImage'
import { MarketTicker } from '../components/home/MarketTicker'
import '../styles/home-hero-actions.css'

export function HomeHero() {
  return (
    <>
      <section className="fx-hero" aria-labelledby="main-title">
        <div className="fx-wrap">
          <div className="fx-intro">
            <HeroHeadline />
            <p>Trade global markets with confidence and clarity.</p>
            <div className="fx-actions flex">
              <a href="#accounts" className="fx-button fx-primary">
                Start Trading
              </a>
              <a href="#markets" className="fx-button fx-secondary">
                Explore Markets
              </a>
            </div>
          </div>
          <HeroImage />
        </div>
      </section>
      <MarketTicker />
    </>
  )
}
