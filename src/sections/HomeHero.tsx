import { HeroHeadline } from '../components/home/HeroHeadline'
import { HeroVideo } from '../components/home/HeroVideo'
import { quotes } from '../data/homepage'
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
          <HeroVideo />
        </div>
      </section>
      <section className="fx-prices" aria-label="Illustrative prices, not live">
        <ul className="fx-wrap">
          {quotes.map(({ symbol, price, change }) => (
            <li key={symbol}>
              <span>{symbol}</span>
              <strong>{price}</strong>
              <small className={change.startsWith('+') ? '' : 'fx-down'}>{change}</small>
            </li>
          ))}
        </ul>
        <p className="fx-wrap">Illustrative prices &bull; not live</p>
      </section>
    </>
  )
}
