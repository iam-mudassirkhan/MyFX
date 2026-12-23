import { useEffect, useState } from 'react'
import { parseMarketNewsFeed, type MarketNewsFeed } from '../data/marketInsights'

interface NewsState {
  status: 'unconnected' | 'loading' | 'live' | 'stale' | 'error'
  feed: MarketNewsFeed | null
  message?: string
}

const configured = (import.meta.env.VITE_MARKET_NEWS_ENDPOINT as string | undefined)?.trim() || ''
const endpoint = /^\/api\/[a-zA-Z0-9/_-]+$/.test(configured) ? configured : ''
const staleAfter = 30 * 60 * 1000

export function useMarketNews() {
  const [state, setState] = useState<NewsState>(() => configured
    ? { status: endpoint ? 'loading' : 'error', feed: null, message: endpoint ? undefined : 'News endpoint configuration is invalid.' }
    : { status: 'unconnected', feed: null })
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
        if (!response.ok) throw new Error('News request failed')
        const feed = parseMarketNewsFeed(await response.json())
        if (disposed || controller !== request) return
        const age = Date.now() - Date.parse(feed.updatedAt)
        if (age < -5 * 60 * 1000 || feed.articles.some((item) => Date.parse(item.publishedAt) > Date.now() + 5 * 60 * 1000)) throw new Error('Invalid news time')
        setState({ status: age > staleAfter ? 'stale' : 'live', feed,
          message: age > staleAfter ? 'The latest available news may be out of date.' : undefined })
      } catch {
        if (!disposed && controller === request) setState((previous) => ({
          status: previous.feed ? 'stale' : 'error', feed: previous.feed,
          message: previous.feed ? 'Refresh failed. Showing the last available news.' : 'Market news is unavailable. Please try again.',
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
