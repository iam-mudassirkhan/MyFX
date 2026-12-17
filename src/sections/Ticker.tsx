import { useState } from 'react'
// import { Pause, Play } from 'lucide-react'
import { ticker } from '../data/markets'
import { Quote } from '../components/markets/Quote'

export function Ticker() {
  const [paused, setPaused] = useState(false)
  console.log('ticker', setPaused)
  return (
    <section className="ticker flex items-center" aria-label="Sample market prices">
      {/* <div className="ticker-status flex items-center">
        <button
          aria-label={paused ? 'Play ticker' : 'Pause ticker'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <Play size={13} fill="currentColor" />
          ) : (
            <Pause size={13} fill="currentColor" />
          )}
        </button>
        Demo data
      </div> */}
      <div className="ticker-window" tabIndex={0} role="group" aria-label="Sample quotes">
        <div className={'tape flex w-max ' + (paused ? 'paused' : '')}>
          {[0, 1, 2].map((n) => (
            <ul key={n} aria-hidden={n !== 0} className="flex">
              {ticker.map((item) => (
                <Quote item={item} key={item.symbol} />
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}
