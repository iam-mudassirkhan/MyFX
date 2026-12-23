import { useEffect, useState } from 'react'
import { demoCalendar, parseCalendarFeed, type CalendarFeed } from '../data/economicCalendar'

interface FeedState {
  status: 'demo' | 'loading' | 'live' | 'stale' | 'error'
  feed: CalendarFeed | null
  message?: string
}

const configured = (import.meta.env.VITE_ECONOMIC_CALENDAR_ENDPOINT as string | undefined)?.trim() || ''
const endpoint = /^\/api\/[a-zA-Z0-9/_-]+$/.test(configured) ? configured : ''
const staleAfter = 15 * 60 * 1000

export function useEconomicCalendar() {
  const [state, setState] = useState<FeedState>(() => configured
    ? { status: endpoint ? 'loading' : 'error', feed: null, message: endpoint ? undefined : 'Calendar endpoint configuration is invalid.' }
    : { status: 'demo', feed: demoCalendar() })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!endpoint) return
    let disposed = false
    let controller: AbortController | undefined
    async function load() {
      controller?.abort()
      const request = new AbortController()
      controller = request
      const timeout = window.setTimeout(() => request.abort(), 12000)
      try {
        const response = await fetch(endpoint, { signal: request.signal, credentials: 'same-origin', cache: 'no-store' })
        if (!response.ok) throw new Error('Calendar request failed')
        const feed = parseCalendarFeed(await response.json())
        if (disposed || controller !== request) return
        const age = Date.now() - Date.parse(feed.updatedAt)
        if (age < -5 * 60 * 1000) throw new Error('Invalid update time')
        setState({ status: age > staleAfter ? 'stale' : 'live', feed,
          message: age > staleAfter ? 'The latest available data may be out of date.' : undefined })
      } catch {
        if (!disposed && controller === request) setState((previous) => ({
          status: previous.feed ? 'stale' : 'error', feed: previous.feed,
          message: previous.feed ? 'Refresh failed. Showing the last available data.' : 'Calendar data is unavailable. Please try again.',
        }))
      } finally {
        window.clearTimeout(timeout)
      }
    }
    void load()
    const timer = window.setInterval(() => void load(), 5 * 60 * 1000)
    return () => {
      disposed = true
      window.clearInterval(timer)
      controller?.abort()
    }
  }, [attempt])

  function retry() {
    if (!endpoint) return
    setState((previous) => ({ ...previous, status: 'loading', message: undefined }))
    setAttempt((value) => value + 1)
  }

  return { ...state, retry, canRetry: !!endpoint }
}
