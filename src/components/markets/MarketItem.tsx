import type { PointerEvent } from 'react'
import type { MarketCategory } from '../../types/markets'

function light(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== 'mouse' || event.buttons !== 0) return
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width
  const y = (event.clientY - rect.top) / rect.height
  el.style.setProperty('--rx', (0.5 - y) * 5 + 'deg')
  el.style.setProperty('--ry', (x - 0.5) * 7 + 'deg')
  el.style.setProperty('--x', x * 100 + '%')
  el.style.setProperty('--y', y * 100 + '%')
}

interface Props {
  market: MarketCategory
  active: boolean
  select: () => void
}
export function MarketItem({ market, active, select }: Props) {
  return (
    <button
      className="market-item"
      aria-pressed={active}
      tabIndex={active ? 0 : -1}
      onPointerMove={light}
      onClick={select}
    >
      <span className="card-glass">
        <span className="model">
          <img src={market.image} alt="" draggable="false" />
        </span>
        <span className="market-label">{market.name}</span>
      </span>
      <span className="market-ring" aria-hidden="true" />
    </button>
  )
}
