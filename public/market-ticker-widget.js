// Observe the widget inside this same-origin frame so the host can show a
// retry state when TradingView cannot load market data.
const container = document.getElementById('ticker')
const symbols = (new URLSearchParams(location.search).get('symbols') || '')
  .split(',').filter((symbol) => /^[A-Z0-9_]+:[A-Z0-9_.!/-]+$/.test(symbol))
const roots = new Set()
const acceleratedTickers = new WeakSet()
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
let scheduled = false
let lastStatus = ''
let lastHeight = 0

function report(status, height = Math.ceil(container.getBoundingClientRect().height)) {
  if (status === lastStatus && height === lastHeight) return
  lastStatus = status
  lastHeight = height
  parent.postMessage({ type: 'foxnance-market-ticker', status, height }, location.origin)
}

function renderedText(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement?.closest('style, script, [hidden]')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    },
  })
  const parts = []
  while (walker.nextNode()) parts.push(walker.currentNode.textContent || '')
  return parts.join(' ')
}

function scan() {
  scheduled = false
  for (const root of roots) {
    const host = root.host
    if (!host.isConnected) {
      roots.delete(root)
      continue
    }
    // TradingView's inner ticker exposes its speed in pixels per second.
    // Leave the vendor default in place if that property changes or disappears.
    if (host.tagName === 'TV-INFINITE-TICKER' && !acceleratedTickers.has(host) &&
      typeof host.speed === 'number' && host.speed > 0) {
      host.speed = Math.round(host.speed * 1.3)
      acceleratedTickers.add(host)
    }
  }
  const text = [...roots].map(renderedText).join(' ')
  if (/something went wrong|unable to fetch|failed to (?:fetch|load)|data (?:is )?unavailable/i.test(text)) {
    report('unavailable')
  } else if (/\d[\d,]*\.\d+/.test(text) && symbols.some((symbol) => text.includes(symbol.split(':')[1]))) {
    report('ready')
  }
}

function schedule() {
  if (!scheduled) {
    scheduled = true
    setTimeout(scan, 120)
  }
}

const observer = new MutationObserver(schedule)
const attachShadow = Element.prototype.attachShadow
Element.prototype.attachShadow = function (options) {
  const root = attachShadow.call(this, options)
  roots.add(root)
  observer.observe(root, { subtree: true, childList: true, characterData: true })
  schedule()
  return root
}

function mountTicker() {
  const reduced = motionPreference.matches
  const tag = reduced ? 'tv-tickers' : 'tv-ticker-tape'
  const scriptName = reduced ? 'tv-tickers.js' : 'tv-ticker-tape.js'
  container.dataset.motion = reduced ? 'reduced' : 'continuous'
  const ticker = document.createElement(tag)
  ticker.setAttribute('symbols', symbols.join(','))
  ticker.setAttribute('direction', 'horizontal')
  ticker.setAttribute('item-size', 'compact')
  ticker.setAttribute('hide-chart', '')
  ticker.setAttribute('theme', 'dark')
  ticker.setAttribute('transparent', '')
  container.replaceChildren(ticker)
  if (!customElements.get(tag) && !document.querySelector(`script[data-widget="${tag}"]`)) {
    const script = document.createElement('script')
    script.type = 'module'
    script.dataset.widget = tag
    script.src = `https://widgets.tradingview-widget.com/w/en/${scriptName}`
    script.onerror = () => report('unavailable')
    document.head.appendChild(script)
  }
}

new ResizeObserver(schedule).observe(container)
window.addEventListener('unhandledrejection', () => report('unavailable'))
window.addEventListener('offline', () => report('unavailable'))
motionPreference.addEventListener('change', mountTicker)

if (!symbols.length || !navigator.onLine) report('unavailable')
else mountTicker()
