import { InstrumentPageLayout } from '../components/markets/InstrumentPageLayout'
import { sharesCfds, instruments, apple } from '../data/sharesCfds'

export function SharesCfdsPage() {
  return <InstrumentPageLayout hero={sharesCfds} rows={instruments} symbol="Apple" candles={apple} />
}
