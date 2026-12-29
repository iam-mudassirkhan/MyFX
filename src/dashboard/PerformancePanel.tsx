import { useCallback, useId, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Info } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { performanceRanges, type DashboardService, type TradingAccountService, type PerformancePoint, type PerformanceRange } from './domain'
import { money } from './format'
import { usePortalResource } from './usePortalResource'
import { ResourceStatus } from './ResourceStatus'

const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const sampleDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const timeLabel = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
const axisNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const chartWidth = 620
const chartHeight = 208
const chartInset = 6

export function Chart({ points, range, label = 'Demo equity performance', zeroBased = false }: {
  points: readonly PerformancePoint[]
  range: string
  label?: string
  zeroBased?: boolean
}) {
  const [active, setActive] = useState<number | null>(null)
  const gradient = useId()
  const detailsId = useId()
  const values = points.map((point) => point.equity.minor)
  const min = zeroBased ? 0 : Math.floor((Math.min(...values) - 1000) / 10000) * 10000
  const max = zeroBased ? Math.max(1, Math.ceil(Math.max(...values) / 2000)) * 2000
    : Math.ceil((Math.max(...values) + 1000) / 10000) * 10000
  const coords = values.map((value, index) => ({
    x: chartInset + index / Math.max(1, values.length - 1) * (chartWidth - chartInset * 2),
    y: (max - value) / (max - min) * chartHeight,
  }))
  const line = coords.map(({ x, y }, index) => (index === 0 ? 'M' : 'L') + x + ' ' + y).join(' ')
  const first = coords[0]
  const last = coords[coords.length - 1]
  const selected = active === null ? undefined : coords[active]
  const point = active === null ? undefined : points[active]
  const ticks = Array.from({ length: 5 }, (_, index) => max - (max - min) * index / 4)
  const dateFormat = range === '1D' ? timeLabel : dateLabel

  function navigatePoints(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      setActive(null)
      return
    }
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1
      : event.key === 'ArrowRight' ? Math.min(points.length - 1, (active ?? -1) + 1)
      : event.key === 'ArrowLeft' ? Math.max(0, (active ?? points.length) - 1) : undefined
    if (next !== undefined) {
      event.preventDefault()
      setActive(next)
    }
  }

  function selectPoint(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width * chartWidth
    const ratio = (x - chartInset) / (chartWidth - chartInset * 2)
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))))
  }

  return (
    <div className="portal-chart">
      <div className="portal-axis-y" aria-hidden="true">{ticks.map((value) => <span key={value}>{axisNumber.format(value / 100)}</span>)}</div>
      <div
        className="portal-chart-plot"
        tabIndex={0}
        role="group"
        aria-label={label + ' in USD, ' + range}
        aria-describedby={detailsId}
        onFocus={() => setActive((current) => current ?? points.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={navigatePoints}
        onPointerDown={(event) => { if (event.pointerType === 'touch') selectPoint(event) }}
        onPointerMove={(event) => {
          if (event.pointerType !== 'touch') selectPoint(event)
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch' && document.activeElement !== event.currentTarget) setActive(null)
        }}
      >
        <svg viewBox={'0 0 ' + chartWidth + ' ' + chartHeight} preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--brand-red)" stopOpacity=".44" />
            <stop offset="1" stopColor="var(--brand-red)" stopOpacity="0" />
          </linearGradient></defs>
          {ticks.map((tick, index) => <line key={tick} className="portal-chart-gridline" x1="0" x2={chartWidth} y1={index * chartHeight / 4} y2={index * chartHeight / 4} />)}
          <path d={line + ' L' + last.x + ' ' + chartHeight + ' H' + first.x + ' Z'} fill={'url(#' + gradient + ')'} />
          <path className="portal-chart-line" d={line} fill="none" vectorEffect="non-scaling-stroke" />
          {selected && <line className="portal-chart-marker" x1={selected.x} x2={selected.x} y1="0" y2={chartHeight} />}
        </svg>
        {selected && point && <div className="portal-chart-tooltip" aria-hidden="true" style={{ left: Math.max(18, Math.min(82, selected.x / chartWidth * 100)) + '%' }}>
          {dateFormat.format(new Date(point.at))}<strong>{money(point.equity)}</strong>
        </div>}
        <span className="portal-sr" id={detailsId}>Tap the chart or use Left and Right Arrow to inspect points. Dates and times are UTC.</span>
        <span className="portal-sr" aria-live="polite">{point ? dateFormat.format(new Date(point.at)) + ', ' + money(point.equity) : ''}</span>
      </div>
      <div className="portal-axis-x" aria-hidden="true">
        {[0, .25, .5, .75, 1].map((position) => <span key={position}>{dateFormat.format(new Date(points[Math.round(position * (points.length - 1))].at))}</span>)}
      </div>
    </div>
  )
}

export function PerformancePanel({ service, userId, accounts, accountId }: {
  service: DashboardService; userId: string; accounts?: TradingAccountService; accountId?: string
}) {
  const [range, setRange] = useState<PerformanceRange>('1M')
  const load = useCallback((signal: AbortSignal) => accounts && accountId
    ? accounts.performance(userId, accountId, range, signal)
    : service.performance(userId, range, signal), [service, accounts, accountId, userId, range])
  const { state, retry } = usePortalResource(load)
  return (
    <GlassPanel className="portal-panel portal-performance" interactive={false}>
      <div className="portal-panel-heading portal-chart-heading">
        <h2>Account Performance <Info size={15} aria-hidden="true" /></h2>
        <div className="portal-range" role="group" aria-label="Performance time range">
          {performanceRanges.map((period) => <button type="button" key={period} aria-pressed={period === range} onClick={() => setRange(period)}>{period}</button>)}
        </div>
      </div>
      {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} />
        : state.data && state.data.length > 1 ? <>
          <Chart key={range} points={state.data} range={range} />
          <p className="portal-chart-caption portal-muted">Illustrative demo history · Ends {sampleDate.format(new Date(state.data[state.data.length - 1].at))} UTC</p>
        </>
          : <p className="portal-data-state">No performance data for this range.</p>}
    </GlassPanel>
  )
}
