import { useEffect, useRef, useState } from 'react'
import '../../styles/tradingview-tools.css'

type WidgetKind = 'calendar' | 'news'

const widgets = {
  calendar: {
    script: 'embed-widget-events.js',
    title: 'Economic Calendar',
    link: 'https://www.tradingview.com/economic-calendar/',
    settings: { colorTheme: 'dark', isTransparent: false, locale: 'en', width: '100%', height: 550 },
  },
  news: {
    script: 'embed-widget-timeline.js',
    title: 'Top stories',
    link: 'https://www.tradingview.com/news/top-providers/tradingview/',
    settings: { feedMode: 'all_symbols', displayMode: 'regular', colorTheme: 'dark', isTransparent: false, locale: 'en', width: '100%', height: 550 },
  },
} as const

export function TradingViewToolWidget({ kind }: { kind: WidgetKind }) {
  const host = useRef<HTMLDivElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const widget = widgets[kind]

  useEffect(() => {
    const container = host.current
    if (!container) return
    let active = true
    const mount = document.createElement('div')
    mount.className = 'tradingview-widget-container'
    const content = document.createElement('div')
    content.className = 'tradingview-widget-container__widget'
    content.style.height = '550px'
    content.style.width = '100%'
    const script = document.createElement('script')
    script.src = 'https://s3.tradingview.com/external-embedding/' + widget.script
    script.async = true
    script.textContent = JSON.stringify(widget.settings)
    const fail = () => {
      if (!active) return
      window.clearTimeout(timeout)
      setStatus('error')
    }
    const ready = () => {
      if (!active) return
      window.clearTimeout(timeout)
      setStatus('ready')
    }
    const seen = new WeakSet<HTMLIFrameElement>()
    const observer = new MutationObserver(() => {
      for (const frame of mount.querySelectorAll('iframe')) {
        if (seen.has(frame)) continue
        seen.add(frame)
        frame.addEventListener('load', ready, { once: true })
        frame.addEventListener('error', fail, { once: true })
      }
    })
    const timeout = window.setTimeout(fail, 20000)
    script.addEventListener('error', fail, { once: true })
    mount.append(content)
    container.replaceChildren(mount)
    observer.observe(mount, { childList: true, subtree: true })
    mount.append(script)
    return () => {
      active = false
      window.clearTimeout(timeout)
      observer.disconnect()
      container.replaceChildren()
    }
  }, [widget, attempt])

  return (
    <div className="tv-tool-widget" role="region" aria-label={widget.title + ' by TradingView'}>
      <div className="tv-tool-host" ref={host} />
      {status !== 'ready' && <div className="tv-tool-message" role="status">
        <p>{status === 'loading' ? 'Loading TradingView…' : 'TradingView could not be loaded. Check your connection or browser blocking settings.'}</p>
        {status === 'error' && <button type="button" className="fx-button fx-outline" onClick={() => { setStatus('loading'); setAttempt((value) => value + 1) }}><span>Retry widget</span></button>}
      </div>}
      <div className="tv-tool-credit"><a href={widget.link} target="_blank" rel="noopener nofollow noreferrer">{widget.title} by TradingView <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a></div>
    </div>
  )
}
