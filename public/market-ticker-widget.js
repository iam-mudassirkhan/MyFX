// Keep TradingView's DOM observation inside this same-origin frame.
// The widget has no public price-error event. Its rendered error text is
// observed so the host can replace the entire strip when data is unavailable.
const container = document.getElementById('ticker')
const symbols = (new URLSearchParams(location.search).get('symbols') || '')
  .split(',').filter((symbol) => /^[A-Z0-9_]+:[A-Z0-9_.!/-]+$/.test(symbol))
const roots = new Set()
let scheduled = false
let lastStatus = ''
let lastHeight = 0

function report(status, height = lastHeight) {
  if (status === lastStatus && height === lastHeight) return
  lastStatus = status
  lastHeight = height
  parent.postMessage({ type: 'foxnance-market-ticker', status, height }, location.origin)
}

function renderedText(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      return (!parent || !parent.closest('style, script, [hidden]'))
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })
  const parts = []
  while (walker.nextNode()) parts.push(walker.currentNode.textContent || '')
  return parts.join(' ')
}

function scan() {
  scheduled = false
  for (const root of roots) if (!root.host.isConnected) roots.delete(root)
  const text = [...roots].map(renderedText).join(' ')
  const height = Math.ceil(container.getBoundingClientRect().height)
  if (/something went wrong|unable to fetch|failed to (?:fetch|load)|data (?:is )?unavailable/i.test(text)) {
    report('unavailable', height)
  } else if (/\d[\d,]*\.\d+/.test(text) && symbols.some((symbol) => text.includes(symbol.split(':')[1]))) {
    report('ready', height)
  }
}

function schedule() {
  if (!scheduled) {
    scheduled = true
    setTimeout(scan, 80)
  }
}

const observer = new MutationObserver(schedule)
// TradingView uses closed shadow roots. Retain them only in this frame to
// observe the displayed loading/error state as the widget updates.
const attachShadow = Element.prototype.attachShadow
Element.prototype.attachShadow = function (options) {
  const root = attachShadow.call(this, options)
  roots.add(root)
  observer.observe(root, { subtree: true, childList: true, characterData: true })
  schedule()
  return root
}

new ResizeObserver(schedule).observe(container)
window.addEventListener('unhandledrejection', () => report('unavailable'))
window.addEventListener('offline', () => report('unavailable'))

if (!symbols.length || !navigator.onLine) {
  report('unavailable')
} else {
  const ticker = document.createElement('tv-tickers')
  ticker.setAttribute('symbols', symbols.join(','))
  ticker.setAttribute('direction', 'horizontal')
  ticker.setAttribute('item-size', 'normal')
  ticker.setAttribute('hide-chart', '')
  ticker.setAttribute('theme', 'dark')
  ticker.setAttribute('transparent', '')
  container.appendChild(ticker)
  const script = document.createElement('script')
  script.type = 'module'
  script.src = 'https://widgets.tradingview-widget.com/w/en/tv-tickers.js'
  script.onerror = () => report('unavailable')
  document.head.appendChild(script)
}
