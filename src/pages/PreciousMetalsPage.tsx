import { InstrumentPageLayout } from '../components/markets/InstrumentPageLayout'
import { preciousMetals, instruments, xauUsd } from '../data/preciousMetals'

export function PreciousMetalsPage() {
  return (
    <InstrumentPageLayout
      hero={preciousMetals}
      rows={instruments}
      symbol="XAU/USD"
      candles={xauUsd}
    />
  )
}
