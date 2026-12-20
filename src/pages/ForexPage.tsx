import { useEffect } from 'react'
import { InstrumentHero } from '../components/markets/InstrumentHero'
import { InstrumentOverviewTable } from '../components/markets/InstrumentOverviewTable'
import { InstrumentTradingChart } from '../components/markets/CandlestickChart'
import { forex, instruments, eurUsd } from '../data/forex'
import '../styles/instrument.css'

export function ForexPage() {
  useEffect(() => {
    const previousTitle = document.title
    const metadata = [
      ['meta[name="description"]', forex.meta],
      ['meta[property="og:title"]', forex.title],
      ['meta[property="og:description"]', forex.meta],
    ].map(([selector, content]) => {
      const element = document.querySelector<HTMLMetaElement>(selector)!
      const previous = element.content
      element.content = content
      return { element, previous }
    })
    document.title = forex.title
    return () => {
      document.title = previousTitle
      for (const { element, previous } of metadata) element.content = previous
    }
  }, [])
  return (
    <div className="fx-wrap instrument-page">
      <InstrumentHero {...forex} />
      <InstrumentOverviewTable rows={instruments} />
      <InstrumentTradingChart symbol="EUR/USD" candles={eurUsd} />
    </div>
  )
}
