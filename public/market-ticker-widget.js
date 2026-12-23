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
let sliding = false
let wrapping = false
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
let hovered = false
let visible = true
let interactionUntil = 0
const styledItems = new WeakSet()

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
  // Center the quote content on phones while keeping the TradingView widget intact.
  for (const root of roots) {
    if (root.host.tagName !== 'TV-TICKER-CHART-ITEM' || styledItems.has(root) || !root.querySelector('.main')) continue
    const style = document.createElement('style')
    style.textContent = `@media (max-width: 700px) {
      .main > div { width: max-content; max-width: 100%; margin-inline: auto; align-items: center; }
      .main .row { justify-content: center; }
    }`
    styledItems.add(root)
    root.appendChild(style)
  }
  const text = [...roots].map(renderedText).join(' ')
  const height = Math.ceil(container.getBoundingClientRect().height)
  if (/something went wrong|unable to fetch|failed to (?:fetch|load)|data (?:is )?unavailable/i.test(text)) {
    report('unavailable', height)
  } else if (/\d[\d,]*\.\d+/.test(text) && symbols.some((symbol) => text.includes(symbol.split(':')[1]))) {
    report('ready', height)
  }
}

function slideQuotes() {
  if (!sliding || wrapping || !visible || document.hidden || hovered || Date.now() < interactionUntil ||
    container.contains(document.activeElement)) return
  const scrollerRoot = [...roots].find((root) => root.host.tagName === 'TV-HORIZONTAL-SCROLLER')
  const scroller = scrollerRoot?.querySelector('.scroller')
  if (!scroller) return
  const max = scroller.scrollWidth - scroller.clientWidth
  if (max <= 1) return
  const viewport = scroller.getBoundingClientRect()
  const items = [...roots].filter((root) => root.host.tagName === 'TV-TICKER-CHART-ITEM')
    .map((root) => root.host.getBoundingClientRect()).filter((item) => item.width > 0)
    .sort((a, b) => a.left - b.left)
  if (!items.length) return
  const leadingInset = items[0].left + scroller.scrollLeft - viewport.left
  const positions = [0, max]
  for (const item of items) {
    // On phones center the single quote. On wider screens align to the
    // widget's item boundaries so its native scroll snapping can settle.
    const inset = scroller.clientWidth <= item.width + 32 ? (scroller.clientWidth - item.width) / 2 : leadingInset
    const position = scroller.scrollLeft + item.left - viewport.left - inset
    positions.push(Math.max(0, Math.min(max, position)))
  }
  const stops = positions.sort((a, b) => a - b).filter((position, index, all) => index === 0 || position - all[index - 1] > 3)
  if (stops.length < 2) return
  let nearest = 0
  for (let i = 1; i < stops.length; i++) {
    if (Math.abs(stops[i] - scroller.scrollLeft) < Math.abs(stops[nearest] - scroller.scrollLeft)) nearest = i
  }
  if (nearest === stops.length - 1) {
    void wrapQuotes(scroller)
    return
  }
  scroller.scrollTo({ left: stops[nearest + 1], behavior: 'smooth' })
}

// Fade at the loop boundary so the next cycle never travels backwards.
async function wrapQuotes(scroller) {
  wrapping = true
  let fadeOut
  let fadeIn
  try {
    if (typeof scroller.animate === 'function') {
      fadeOut = scroller.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })
      await fadeOut.finished
    }
    scroller.scrollTo({ left: 0, behavior: 'instant' })
    fadeOut?.cancel()
    if (typeof scroller.animate === 'function') {
      fadeIn = scroller.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 })
      await fadeIn.finished
    }
  } catch {
    // A detached widget can cancel an animation during navigation.
  } finally {
    fadeOut?.cancel()
    fadeIn?.cancel()
    wrapping = false
  }
}

sliding = !motionPreference.matches
motionPreference.addEventListener('change', () => { sliding = !motionPreference.matches })
container.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') hovered = true })
container.addEventListener('pointerleave', () => { hovered = false })
for (const event of ['pointerdown', 'wheel', 'keydown', 'touchstart']) {
  container.addEventListener(event, () => { interactionUntil = Date.now() + 8000 }, { passive: true, capture: true })
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }).observe(container)
}
window.setInterval(slideQuotes, 4500)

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
