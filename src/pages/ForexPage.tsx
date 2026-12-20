import { InstrumentPageLayout } from '../components/markets/InstrumentPageLayout'
import { forex, instruments, eurUsd } from '../data/forex'

export function ForexPage() {
  return <InstrumentPageLayout hero={forex} rows={instruments} symbol="EUR/USD" candles={eurUsd} />
}
