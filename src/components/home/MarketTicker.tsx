import { useEffect, useRef, useState } from 'react'
import { tradingViewSymbols } from '../../data/tradingView'

type Status = 'loading' | 'ready' | 'unavailable'

export function MarketTicker() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [attempt, setAttempt] = useState(0)
  const [height, setHeight] = useState(46)
  useEffect(() => {
    const timeout = window.setTimeout(() => setStatus('unavailable'), 25000)
    function receive(event: MessageEvent<unknown>) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return
      if (!event.data || typeof event.data !== 'object') return
      const message = event.data as { type?: string; status?: string; height?: number }
      if (message.type !== 'foxnance-market-ticker') return
      if (message.status === 'ready' || message.status === 'unavailable') {
        const nextStatus = message.status
        window.clearTimeout(timeout)
        // A failed widget stays failed until the visitor explicitly retries.
        setStatus((previous) => previous === 'unavailable' ? previous : nextStatus)
      }
      if (typeof message.height === 'number' && Number.isFinite(message.height))
        setHeight(Math.max(40, Math.min(160, message.height)))
    }
    window.addEventListener('message', receive)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('message', receive)
    }
  }, [attempt])

  function retry() {
    setHeight(46)
    setStatus('loading')
    setAttempt((value) => value + 1)
  }

  return (
    <section className="fx-prices" aria-label="Market prices from TradingView">
      <div className="fx-wrap">
        <div className="fx-price-card" data-status={status} aria-busy={status === 'loading'}>
          {status !== 'unavailable' && (
            <div className="fx-ticker-viewport" style={{ height: height * 0.94 }}>
              <iframe
                key={attempt}
                ref={frame}
                className="fx-ticker-frame"
                title="Live market prices from TradingView"
                src={'/market-ticker-widget.html?symbols=' + encodeURIComponent(tradingViewSymbols.join(','))}
                style={{ height }}
                aria-hidden={status !== 'ready'}
                tabIndex={status === 'ready' ? 0 : -1}
              />
            </div>
          )}
          {status === 'loading' && <p className="fx-ticker-status" role="status">Loading market prices…</p>}
          {status === 'unavailable' && (
            <div className="fx-ticker-error" role="status">
              <div>
                <strong>Unable to fetch price</strong>
                <p>Market data may be temporarily unavailable. Check your connection or try again.</p>
              </div>
              <button type="button" onClick={retry}>Try again</button>
            </div>
          )}
        </div>
        <p className="fx-ticker-credit">
          <a href="https://www.tradingview.com/markets/?utm_source=my-fx.vercel.app&utm_medium=widget_new&utm_campaign=tickers" target="_blank" rel="noopener noreferrer">
            Markets today<span className="sr-only"> (opens in a new tab)</span>
          </a>
          {' '}by TradingView · Prices may be delayed depending on the instrument.
        </p>
      </div>
    </section>
  )
}
