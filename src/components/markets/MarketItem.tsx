import type { PointerEvent } from 'react'
import type { MarketCategory } from '../../types/markets'

function tilt(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== 'mouse') return
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width,
    y = (event.clientY - rect.top) / rect.height
  el.style.setProperty('--rx', (0.5 - y) * 10 + 'deg')
  el.style.setProperty('--ry', (x - 0.5) * 15 + 'deg')
  el.style.setProperty('--x', x * 100 + '%')
  el.style.setProperty('--y', y * 100 + '%')
}

export function MarketItem({
  market,
  offset,
  select,
}: {
  market: MarketCategory
  offset: number
  select: () => void
}) {
  return (
    <button
      className="market-item"
      data-position={offset}
      aria-pressed={offset === 0}
      tabIndex={offset === 0 ? 0 : -1}
      onPointerMove={tilt}
      onClick={select}
    >
      <span className="model">
        <img src={market.image} alt="" draggable="false" />
        <img className="reflection" src={market.image} alt="" draggable="false" />
      </span>
      <span className="market-label">{market.name}</span>
    </button>
  )
}
