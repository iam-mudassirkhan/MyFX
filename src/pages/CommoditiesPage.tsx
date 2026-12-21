import { InstrumentPageLayout } from '../components/markets/InstrumentPageLayout'
import { commodities, instruments, wti } from '../data/commodities'

export function CommoditiesPage() {
  return <InstrumentPageLayout hero={commodities} rows={instruments} symbol="WTI" candles={wti} />
}
