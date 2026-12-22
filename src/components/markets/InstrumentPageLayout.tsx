import { useEffect, type ComponentProps } from 'react'
import { InstrumentHero } from './InstrumentHero'
import { InstrumentOverviewTable } from './InstrumentOverviewTable'
import { InstrumentTradingChart } from './CandlestickChart'
import type { Instrument, Candle } from '../../types/instruments'
import { useCardTilt } from '../../hooks/useCardTilt'
import '../../styles/instrument.css'

interface Props {
  hero: ComponentProps<typeof InstrumentHero> & { title: string; meta: string }
  rows: Instrument[]
  symbol: string
  candles: Candle[]
}

export function InstrumentPageLayout({ hero, rows, symbol, candles }: Props) {
  const cardTilt = useCardTilt('.instrument-table, .instrument-chart')
  useEffect(() => {
    const previousTitle = document.title
    const metadata = [
      ['meta[name="description"]', hero.meta],
      ['meta[property="og:title"]', hero.title],
      ['meta[property="og:description"]', hero.meta],
    ].map(([selector, content]) => {
      const element = document.querySelector<HTMLMetaElement>(selector)!
      const previous = element.content
      element.content = content
      return { element, previous }
    })
    document.title = hero.title
    return () => {
      document.title = previousTitle
      for (const { element, previous } of metadata) element.content = previous
    }
  }, [hero.meta, hero.title])
  return (
    <div ref={cardTilt} className="fx-wrap instrument-page">
      <InstrumentHero {...hero} />
      <InstrumentOverviewTable rows={rows} />
      <InstrumentTradingChart symbol={symbol} candles={candles} />
    </div>
  )
}
