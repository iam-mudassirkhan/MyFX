import { Bitcoin } from 'lucide-react'
import { priceOf } from '../../data/markets'
import type { Instrument } from '../../types/markets'
import gold from '../../assets/metals.webp'

function SymbolIcon({ name }: { name: Instrument['icon'] }) {
  if (name === 'gold') return <img src={gold} alt="" className="gold-icon" />
  return (
    <span className={'symbol ' + name} aria-hidden="true">
      {name === 'btc' && <Bitcoin size={16} strokeWidth={3} />}
      {name === 'nas' && '100'}
      {name === 'eu' && (
        <svg viewBox="0 0 24 24">
          {Array.from({ length: 12 }, (_, i) => (
            <circle
              key={i}
              cx="12"
              cy="4.5"
              r="1"
              transform={'rotate(' + i * 30 + ' 12 12)'}
              fill="#ffdf21"
            />
          ))}
        </svg>
      )}
      {name === 'gb' && (
        <svg viewBox="0 0 24 24" fill="none">
          <path stroke="white" strokeWidth="5" d="M0 0L24 24M24 0L0 24" />
          <path stroke="#d21d36" strokeWidth="2" d="M0 0L24 24M24 0L0 24" />
          <path stroke="white" strokeWidth="8" d="M12 0V24M0 12H24" />
          <path stroke="#d21d36" strokeWidth="5" d="M12 0V24M0 12H24" />
        </svg>
      )}
    </span>
  )
}

export function Change({ value }: { value: number }) {
  return (
    <span className={'movement ' + (value > 0 ? 'up' : value < 0 ? 'down' : '')}>
      {value > 0 ? '+' : ''}
      {value.toFixed(2)}%<i aria-hidden="true" />
    </span>
  )
}

export function Quote({ item }: { item: Instrument }) {
  return (
    <li className="flex items-center gap-2">
      <SymbolIcon name={item.icon} />
      <strong>{item.symbol}</strong>
      <span>{priceOf(item)}</span>
      <Change value={item.change} />
    </li>
  )
}
