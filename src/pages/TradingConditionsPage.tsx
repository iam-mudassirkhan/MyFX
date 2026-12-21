import { useEffect } from 'react'
import { InstrumentHero } from '../components/markets/InstrumentHero'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Section } from '../components/ui/Section'
import { riskAwareness, tradingConditions, tradingSpecifications } from '../data/tradingConditions'
import { useCardTilt } from '../hooks/useCardTilt'
import '../styles/instrument.css'
import '../styles/trading-conditions.css'

export function TradingConditionsPage() {
  const cardTilt = useCardTilt('.conditions-glass')
  useEffect(() => {
    const previousTitle = document.title
    const metadata = [
      ['meta[name="description"]', tradingConditions.meta],
      ['meta[property="og:title"]', tradingConditions.title],
      ['meta[property="og:description"]', tradingConditions.meta],
    ].map(([selector, content]) => {
      const element = document.querySelector<HTMLMetaElement>(selector)!
      const previous = element.content
      element.content = content
      return { element, previous }
    })
    document.title = tradingConditions.title
    return () => {
      document.title = previousTitle
      for (const { element, previous } of metadata) element.content = previous
    }
  }, [])

  return (
    <div ref={cardTilt} className="fx-wrap conditions-page">
      <InstrumentHero {...tradingConditions} />
      <Section
        id="specifications"
        title="Trading specifications"
        subtitle="Final contract specifications, pricing and conditions are pending."
      >
        <GlassPanel className="conditions-glass conditions-table">
          <table aria-labelledby="specifications-title">
            <thead>
              <tr>
                <th scope="col">Specification</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {tradingSpecifications.map(({ name, status }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassPanel>
      </Section>
      <section className="conditions-risk" aria-labelledby="risk-awareness-title">
        <GlassPanel className="conditions-glass conditions-risk-panel">
          <h2 id="risk-awareness-title">{riskAwareness.title}</h2>
          <p>{riskAwareness.description}</p>
        </GlassPanel>
      </section>
    </div>
  )
}
