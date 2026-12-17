import { useState } from 'react'
import { Search, Star } from 'lucide-react'
import { instruments, markets, priceOf } from '../../data/markets'
import type { MarketId } from '../../types/markets'
import { Change } from './Quote'

interface Props {
  market?: MarketId
  watchlist?: boolean
  saved: string[]
  toggle: (symbol: string) => void
}

export function Instruments({ market, watchlist, saved, toggle }: Props) {
  const [filter, setFilter] = useState<string>(watchlist ? 'saved' : (market ?? 'all'))
  const [query, setQuery] = useState('')
  const list =
    filter === 'saved'
      ? instruments.filter((i) => saved.includes(i.symbol))
      : (markets.find((m) => m.id === filter)?.instruments ?? instruments)
  const normalized = query.trim().replaceAll('/', '').toLowerCase()
  const results = list.filter((i) =>
    (i.symbol + ' ' + i.name).toLowerCase().replaceAll('/', '').includes(normalized),
  )
  return (
    <>
      <h2 id="dialog-heading">Browse instruments</h2>
      <p>Demo data · Sample prices and daily changes</p>
      <div className="filters flex gap-2">
        <label className="flex items-center gap-2">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search instruments"
            placeholder="Name or symbol"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter markets"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All markets</option>
          <option value="saved">Watchlist ({saved.length})</option>
          {markets.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
      <div className="quote-list">
        {results.map((i) => {
          const pinned = saved.includes(i.symbol)
          return (
            <div key={i.symbol} className="quote-row">
              <div>
                <strong>{i.symbol}</strong>
                <small>{i.name}</small>
              </div>
              <span>{priceOf(i)}</span>
              <Change value={i.change} />
              <button
                aria-pressed={pinned}
                aria-label={'Watch ' + i.symbol}
                onClick={() => toggle(i.symbol)}
              >
                <Star size={18} fill={pinned ? 'currentColor' : 'none'} />
              </button>
            </div>
          )
        })}
        {!results.length && (
          <p role="status" className="py-8">
            {filter === 'saved' && !saved.length
              ? 'Choose All markets and star an instrument to start your watchlist.'
              : 'No matches. Try another symbol or market.'}
          </p>
        )}
      </div>
      <p className="note">
        Star instruments to keep them on your watchlist until you refresh the page.
      </p>
    </>
  )
}
