import { InstrumentPageLayout } from '../components/markets/InstrumentPageLayout'
import { cryptoCfds, instruments, btcUsd } from '../data/cryptoCfds'

export function CryptoCfdsPage() {
  return <InstrumentPageLayout hero={cryptoCfds} rows={instruments} symbol="BTC/USD" candles={btcUsd} />
}
