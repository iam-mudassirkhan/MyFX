export type Impact = 'high' | 'medium' | 'low'
export interface CalendarEvent {
  id: string
  time: string
  currency: string
  title: string
  impact: Impact
  actual: string | null
  forecast: string | null
  previous: string | null
}

export interface CalendarFeed {
  source: string
  updatedAt: string
  events: CalendarEvent[]
}

export function calendarDate(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const part = (name: string) => parts.find((item) => item.type === name)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function demoCalendar(now = new Date()): CalendarFeed {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const events: CalendarEvent[] = []
  for (const day of [-1, 0, 1]) {
    for (const [index, item] of [
      ['USD', 'Example inflation release', 'high', 13],
      ['EUR', 'Example business survey', 'medium', 9],
      ['GBP', 'Example retail activity', 'low', 11],
      ['JPY', 'Example policy announcement', 'high', 1],
    ].entries()) {
      const [currency, title, impact, hour] = item as [string, string, Impact, number]
      events.push({
        id: `demo-${day}-${index}`, time: new Date(start + (day * 24 + hour) * 3600000).toISOString(),
        currency, title, impact, actual: null, forecast: null, previous: null,
      })
    }
  }
  return { source: 'Illustrative sample', updatedAt: now.toISOString(), events }
}

function timestamp(value: unknown): value is string {
  return typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value))
}

export function parseCalendarFeed(value: unknown): CalendarFeed {
  if (!value || typeof value !== 'object') throw new Error('Invalid calendar response')
  const feed = value as Record<string, unknown>
  if (typeof feed.source !== 'string' || !feed.source.trim() || !timestamp(feed.updatedAt) || !Array.isArray(feed.events) || feed.events.length > 2000) throw new Error('Invalid calendar response')
  const events = feed.events.map((entry: unknown): CalendarEvent => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid event')
    const event = entry as Record<string, unknown>
    const optional = (key: string) => event[key] == null || typeof event[key] === 'string'
    if (typeof event.id !== 'string' || !event.id || !timestamp(event.time) ||
      typeof event.currency !== 'string' || !/^[A-Z]{3}$/.test(event.currency) ||
      typeof event.title !== 'string' || !event.title || !['high', 'medium', 'low'].includes(String(event.impact)) ||
      !['actual', 'forecast', 'previous'].every(optional)) throw new Error('Invalid event')
    return { id: event.id, time: event.time, currency: event.currency, title: event.title, impact: event.impact as Impact,
      actual: event.actual as string | null ?? null, forecast: event.forecast as string | null ?? null, previous: event.previous as string | null ?? null }
  })
  if (new Set(events.map((event) => event.id)).size !== events.length) throw new Error('Duplicate event IDs')
  return { source: feed.source, updatedAt: feed.updatedAt, events }
}
