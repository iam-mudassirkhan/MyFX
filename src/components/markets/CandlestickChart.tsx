import type { Candle } from '../../types/instruments'
import { Section } from '../ui/Section'
import { GlassPanel } from '../ui/GlassPanel'

type ChartProps = { symbol: string; candles: Candle[] }

export function CandlestickChart({ symbol, candles }: ChartProps) {
  if (!candles.length) return null
  const max = Math.max(...candles.map((c) => c.high))
  const min = Math.min(...candles.map((c) => c.low))
  const y = (price: number) => 245 - ((price - min) / (max - min || 1)) * 181
  const step = 1136 / Math.max(candles.length - 1, 1)
  const width = step * 0.27

  return (
    <svg
      viewBox="0 0 1200 255"
      preserveAspectRatio="none"
      role="img"
      aria-label={symbol + ' illustrative candlestick chart'}
    >
      <desc>
        {candles.length} example periods for {symbol}. White candles indicate a rise, red candles a fall. Thin
        wicks mark highs and lows. No live data.
      </desc>
      {Array.from({ length: 5 }, (_, i) => (
        <line className="chart-grid" key={i} x1="0" x2="1200" y1={i * 47} y2={i * 47} />
      ))}
      {candles.map(({ open, high, low, close }, i) => {
        const x = 10 + i * step
        return (
          <g key={i} className={close >= open ? 'candle-up' : 'candle-down'}>
            <line x1={x} x2={x} y1={y(high)} y2={y(low)} stroke="currentColor" />
            <rect
              x={x - width / 2}
              y={y(Math.max(open, close))}
              width={width}
              height={Math.max(1, Math.abs(y(open) - y(close)))}
              fill="currentColor"
            />
          </g>
        )
      })}
    </svg>
  )
}

export function InstrumentTradingChart(props: ChartProps) {
  return (
    <Section id="chart" title="Trading chart" subtitle="Illustrative chart — not live market data.">
      <GlassPanel className="instrument-chart">
        <figure>
          <figcaption>
            <strong>{props.symbol}</strong>
            <span>Illustrative chart</span>
          </figcaption>
          <CandlestickChart {...props} />
        </figure>
      </GlassPanel>
    </Section>
  )
}
