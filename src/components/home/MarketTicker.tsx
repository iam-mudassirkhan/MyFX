import { createElement, useEffect, useState } from 'react'
import { tradingViewSymbols } from '../../data/tradingView'

const tag = 'tv-tickers'
const scriptUrl = 'https://widgets.tradingview-widget.com/w/en/tv-tickers.js'
let widgetLoad: Promise<void> | undefined

function loadTradingViewTicker() {
  if (customElements.get(tag)) return Promise.resolve()
  if (!widgetLoad) {
    widgetLoad = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.type = 'module'
      script.src = scriptUrl

      const fail = () => {
        window.clearTimeout(timeout)
        script.remove()
        reject(new Error('TradingView ticker could not be loaded'))
      }
      const timeout = window.setTimeout(fail, 15000)
      script.onerror = fail
      script.onload = () => {
        void customElements.whenDefined(tag).then(() => {
          window.clearTimeout(timeout)
          resolve()
        })
      }
      document.head.appendChild(script)
    }).catch((error: unknown) => {
      widgetLoad = undefined
      throw error
    })
  }
  return widgetLoad
}

export function MarketTicker() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')

  useEffect(() => {
    let active = true
    void loadTradingViewTicker().then(
      () => { if (active) setStatus('ready') },
      () => { if (active) setStatus('unavailable') },
    )
    return () => { active = false }
  }, [])

  return (
    <section className="fx-prices" aria-label="Market prices from TradingView">
      <div className="fx-wrap">
        <div className="fx-price-card" data-status={status} aria-busy={status === 'loading'}>
          {status === 'ready' ? createElement(tag, {
            symbols: tradingViewSymbols.join(','),
            direction: 'horizontal',
            'item-size': 'normal',
            'hide-chart': '',
            theme: 'dark',
            transparent: '',
          }) : (
            <p className="fx-ticker-status" role="status">
              {status === 'loading' ? 'Loading TradingView prices…' : (
                <>Market prices are currently unavailable. <a href="https://www.tradingview.com/markets/">View on TradingView</a></>
              )}
            </p>
          )}
        </div>
        <p className="fx-ticker-credit">
          Prices may be delayed depending on the instrument.
        </p>
      </div>
    </section>
  )
}
