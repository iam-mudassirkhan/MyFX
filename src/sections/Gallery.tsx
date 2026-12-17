import { type KeyboardEvent, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { BorderLight } from '../components/ui/BorderLight'
import { markets } from '../data/markets'
import { MarketItem } from '../components/markets/MarketItem'
import { useSwipe } from '../hooks/useSwipe'
import type { OpenDialog } from '../types/markets'

interface Props {
  index: number
  select: Dispatch<SetStateAction<number>>
  open: OpenDialog
}
export function Gallery({ index, select, open }: Props) {
  const count = markets.length
  const active = markets[index]
  const move = (steps: number) => select((current) => (current + steps + count) % count)
  const { rail: items, marker, base, events } = useSwipe(index, count, select)
  function onKey(event: KeyboardEvent) {
    const next = {
      ArrowRight: (index + 1) % count,
      ArrowLeft: (index + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    select(next)
    if (items.current?.contains(event.target as Node)) {
      requestAnimationFrame(() =>
        items.current
          ?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
          ?.focus({ preventScroll: true }),
      )
    }
  }
  return (
    <section
      id="markets"
      aria-labelledby="gallery-heading"
      aria-roledescription="carousel"
      className="gallery"
      onKeyDown={onKey}
    >
      <div className="eyebrow justify-center">Asset classes</div>
      <h2 id="gallery-heading">Explore our markets</h2>
      <div className="stage">
        <div className="plinth" aria-hidden="true">
          <svg className="turntable" viewBox="-100 -100 200 200" preserveAspectRatio="none">
            <g ref={base}>
              {markets.map((market, i) => (
                <g key={market.id} transform={`rotate(${(360 * i) / count})`}>
                  <path d="M0 0 L-9 99 Q0 101 9 99 Z" fill="#ffffff10" />
                  <path d="M-11 99 Q0 101 11 99" fill="none" stroke="#ffffff64" strokeWidth="2" />
                </g>
              ))}
            </g>
          </svg>
        </div>
        <button className="circle prev" aria-label="Previous market" onClick={() => move(-1)}>
          <BorderLight />
          <ArrowLeft size={20} />
        </button>
        <div className="items" ref={items} {...events}>
          {markets.map((market, i) => (
            <MarketItem
              key={market.id}
              market={market}
              active={i === index}
              select={() => select(i)}
            />
          ))}
        </div>
        <button className="circle next" aria-label="Next market" onClick={() => move(1)}>
          <BorderLight />
          <ArrowRight size={20} />
        </button>
      </div>
      <div className="indicators flex justify-center">
        <span className="active-dot" ref={marker} aria-hidden="true" />
        {markets.map((m, i) => (
          <button
            key={m.id}
            aria-label={'Show ' + m.name}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="details wrap">
        <div aria-live="polite" aria-atomic="true">
          <div className="detail-copy">
            <h3>{active.name}</h3>
            <p key={active.id}>{active.description}</p>
            <ul className="flex flex-wrap gap-2">
              {active.instruments.map((i) => (
                <li key={i.symbol}>{i.symbol}</li>
              ))}
            </ul>
          </div>
        </div>
        <button
          className="btn primary"
          onClick={() => open({ type: 'instruments', market: active.id })}
        >
          Explore {active.shortName} <ArrowRight size={17} />
        </button>
      </div>
    </section>
  )
}
