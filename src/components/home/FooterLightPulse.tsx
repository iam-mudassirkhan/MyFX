import { useEffect, useId, useRef, useSyncExternalStore } from 'react'

// Coordinates follow the light in the approved 1600 × 533 footer artwork.
const wavePath = [
  'M0 476',
  'C13.33 474.33 26.67 473.35 40 471 C53.33 468.65 66.67 462.2 80 459 C93.33 455.8 106.67 452.78 120 451',
  'C133.33 449.22 146.67 447.67 160 447 C180 446 200 445 220 445 C240 445 260 446.08 280 447',
  'C306.67 448.23 333.33 450.71 360 453 C386.67 455.29 413.33 458.51 440 461 C466.67 463.49 493.33 466.3 520 468',
  'C546.67 469.7 573.33 471.11 600 472 C626.67 472.89 653.33 473.66 680 474 C718.33 474.49 756.67 475 795 475',
  'C823.33 475 851.67 474.54 880 474 C906.67 473.49 933.33 471.7 960 470 C986.67 468.3 1013.33 465.49 1040 463',
  'C1066.67 460.51 1093.33 457.82 1120 455 C1146.67 452.18 1173.33 449.3 1200 446 C1226.67 442.7 1253.33 438.3 1280 435',
  'C1306.67 431.7 1333.33 429 1360 426 C1386.67 423 1413.33 419.82 1440 417 C1466.67 414.18 1493.33 411.05 1520 409',
  'C1546.67 406.95 1573.33 405.67 1600 404',
].join(' ')
const motionQuery = '(prefers-reduced-motion: reduce)'

function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

function prefersReducedMotion() {
  return window.matchMedia(motionQuery).matches
}

export function FooterLightPulse() {
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => true)
  const svgRef = useRef<SVGSVGElement>(null)
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')

  useEffect(() => {
    const svg = svgRef.current
    if (!svg || !('IntersectionObserver' in window)) return
    // Pause the SVG timeline when the footer is offscreen or the tab is hidden.
    const update = (visible: boolean) => {
      if (visible && !document.hidden) svg.unpauseAnimations()
      else svg.pauseAnimations()
    }
    update(false)
    let visible = false
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update(visible)
    })
    const onVisibilityChange = () => update(visible)
    observer.observe(svg)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [reducedMotion])

  if (reducedMotion) return null

  return (
    <svg
      ref={svgRef}
      className="fx-footer-light-pulse"
      viewBox="0 0 1600 533"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={id + '-glow'}>
          <stop offset="0" stopColor="#ff3049" stopOpacity=".65" />
          <stop offset=".38" stopColor="#ed1f37" stopOpacity=".28" />
          <stop offset="1" stopColor="#ed1f37" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + '-trail'}>
          <stop offset="0" stopColor="#ed1f37" stopOpacity="0" />
          <stop offset=".72" stopColor="#ff2541" stopOpacity=".5" />
          <stop offset="1" stopColor="#ff5265" stopOpacity=".85" />
        </linearGradient>
        <radialGradient id={id + '-core'}>
          <stop offset="0" stopColor="#fff" />
          <stop offset=".22" stopColor="#ffb0b8" />
          <stop offset=".58" stopColor="#ff344d" />
          <stop offset="1" stopColor="#ed1f37" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g opacity="0">
        <animate
          attributeName="opacity"
          values="0;0;1;1;0;0"
          keyTimes="0;.025;.09;.91;.975;1"
          dur="5s"
          repeatCount="indefinite"
        />
        <animateMotion path={wavePath} calcMode="paced" rotate="auto" dur="5s" repeatCount="indefinite" />
        <ellipse cx="-18" cy="0" rx="64" ry="15" fill={'url(#' + id + '-glow)'} />
        <ellipse cx="0" cy="0" rx="27" ry="9" fill={'url(#' + id + '-glow)'} />
        <path d="M-58 0 Q-22 -2 1 0 Q-22 2 -58 0Z" fill={'url(#' + id + '-trail)'} />
        <ellipse cx="0" cy="0" rx="12" ry="2.2" fill={'url(#' + id + '-core)'} />
      </g>
    </svg>
  )
}
