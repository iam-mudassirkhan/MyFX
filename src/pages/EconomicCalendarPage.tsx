import { useState } from 'react'
import { ToolPageLayout } from '../components/tools/ToolPageLayout'
import { TradingViewToolWidget } from '../components/tools/TradingViewToolWidget'
import { MarketNewsUpdates } from '../components/tools/MarketNewsUpdates'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Section } from '../components/ui/Section'
import { calendarDate } from '../data/economicCalendar'
import { useEconomicCalendar } from '../hooks/useEconomicCalendar'
import '../styles/trading-tools.css'

const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const zones = [...new Set([localZone, 'UTC', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Karachi', 'Asia/Tokyo'])]
const customCalendar = Boolean(import.meta.env.VITE_ECONOMIC_CALENDAR_ENDPOINT?.trim())

export function EconomicCalendarPage() {
  const { status, feed, message, retry, canRetry } = useEconomicCalendar()
  const [zone, setZone] = useState(localZone)
  const [date, setDate] = useState(() => calendarDate(new Date(), localZone))
  const [currency, setCurrency] = useState('all')
  const [impact, setImpact] = useState('all')
  const currencies = [...new Set(feed?.events.map((event) => event.currency) ?? [])].sort()
  const events = (feed?.events ?? []).filter((event) =>
    (!date || calendarDate(new Date(event.time), zone) === date) &&
    (currency === 'all' || event.currency === currency) && (impact === 'all' || event.impact === impact),
  ).sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
  const timeFormat = new Intl.DateTimeFormat(undefined, { timeZone: zone, hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })

  function changeZone(next: string) {
    if (date === calendarDate(new Date(), zone)) setDate(calendarDate(new Date(), next))
    setZone(next)
  }
  function reset() {
    setZone(localZone)
    setDate(calendarDate(new Date(), localZone))
    setCurrency('all')
    setImpact('all')
  }
  return (
    <ToolPageLayout
      title="Economic calendar" accent="Market insight." breadcrumb="Tools & resources"
      description="Explore scheduled economic events, currencies and market impact."
      art="calculator" artworkAlt="Black and silver trading calculator"
    >
      <Section id="upcoming-events" title="Economic events" subtitle={customCalendar ? 'Times are shown in the selected time zone.' : 'Economic calendar supplied by TradingView.'}>
        {customCalendar ? <GlassPanel className="calendar-panel" interactive={false}>
          <div className="calendar-status" role="status">
            <strong>{status === 'demo' ? 'Illustrative demo data' : status === 'loading' ? 'Loading calendar' : status === 'live' ? `Source · ${feed?.source}` : status === 'stale' ? 'Data may be stale' : 'Calendar unavailable'}</strong>
            <p>{message || (status === 'demo' ? 'Live feed is not connected. These example events do not represent real releases.' : feed ? `Last updated ${new Intl.DateTimeFormat(undefined, { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(feed.updatedAt))}.` : 'Fetching the calendar from the configured provider.')}</p>
            {canRetry && <button className="calendar-retry" type="button" onClick={retry}><span>Refresh calendar</span></button>}
          </div>
          <div className="calendar-filters">
            <label>Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
            <label>Currency<select aria-label="Currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
              <option value="all">All currencies</option>{currencies.map((item) => <option key={item}>{item}</option>)}
            </select></label>
            <label>Impact<select aria-label="Impact" value={impact} onChange={(event) => setImpact(event.target.value)}>
              <option value="all">All impacts</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select></label>
            <label>Time zone<select aria-label="Time zone" value={zone} onChange={(event) => changeZone(event.target.value)}>
              {zones.map((item) => <option key={item}>{item}</option>)}
            </select></label>
            <button className="fx-button fx-outline" type="button" onClick={reset}><span>Reset filters</span></button>
          </div>
          {feed && (events.length ? <>
            <div className="tool-table-scroll calendar-table-scroll" role="region" aria-label="Economic events table" tabIndex={0}>
            <table>
              <thead><tr>{['Date / time', 'Currency', 'Event', 'Impact', 'Actual', 'Forecast', 'Previous'].map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
              <tbody>{events.map((event) => <tr key={event.id}>
                <th scope="row"><time dateTime={event.time}>{calendarDate(new Date(event.time), zone)} · {timeFormat.format(new Date(event.time))}</time></th>
                <td>{event.currency}</td><td>{event.title}</td><td className={`impact-${event.impact}`}>{event.impact}</td>
                <td>{event.actual || '—'}</td><td>{event.forecast || '—'}</td><td>{event.previous || '—'}</td>
              </tr>)}</tbody>
            </table>
            </div>
            <ul className="calendar-mobile-events" aria-label="Economic events">
              {events.map((event) => <li key={event.id}>
                <div className="calendar-mobile-meta"><span>{event.currency} · {event.impact} impact</span>
                  <time dateTime={event.time}>{calendarDate(new Date(event.time), zone)} · {timeFormat.format(new Date(event.time))}</time>
                </div>
                <h3>{event.title}</h3>
                <dl>{[['Actual', event.actual], ['Forecast', event.forecast], ['Previous', event.previous]].map(([label, value]) =>
                  <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
              </li>)}
            </ul>
          </> : <p className="calendar-empty">No events match these filters. Try another date or reset the filters.</p>)}
        </GlassPanel> : <GlassPanel className="tv-tool-panel" interactive={false}><TradingViewToolWidget kind="calendar" /></GlassPanel>}
      </Section>
      <MarketNewsUpdates />
    </ToolPageLayout>
  )
}
