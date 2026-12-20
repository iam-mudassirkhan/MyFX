import { InstrumentPageLayout } from '../components/markets/InstrumentPageLayout'
import { indices, instruments, us500 } from '../data/indices'

export function IndicesPage() {
  return <InstrumentPageLayout hero={indices} rows={instruments} symbol="US 500" candles={us500} />
}
