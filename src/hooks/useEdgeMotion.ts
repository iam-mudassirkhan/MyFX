import { useEffect, useState, type RefObject } from 'react'

const surfaces = '.fx-card, .account-glass, .glass-panel:not(.glass-panel--static), .card-glass, button:not(.fx-link, .tool-card-action), .fx-button, .circle, .fx-login, .fx-navigation, .fx-price-card'
const pixelsPerSecond = 360

export type EdgeTarget = {
  element: HTMLElement
  host: HTMLElement
  radius: number
  duration: number
  dash: number
}

function measureEdge(element: HTMLElement): EdgeTarget | null {
  const width = element.clientWidth - 2
  const creditSpace = element.matches('.fx-price-card[data-status="ready"]')
    ? parseFloat(getComputedStyle(element).getPropertyValue('--ticker-credit-space')) || 0
    : 0
  const height = element.clientHeight - 2 - creditSpace
  if (width <= 0 || height <= 0) return null

  const style = getComputedStyle(element)
  const corner = style.borderTopLeftRadius
  const value = parseFloat(corner) || 0
  const outerRadius = element.matches('.fx-group > button')
    ? element.clientHeight / 2
    : Math.min(value * (corner.includes('%') ? Math.min(width, height) / 100 : 1), element.clientWidth / 2, element.clientHeight / 2)
  const radius = Math.max(0, outerRadius - 1)
  const perimeter = 2 * (width + height) - (8 - 2 * Math.PI) * radius
  const length = element.matches('.fx-price-card') ? 140
    : element.matches('.fx-navigation') ? 100
      : element.matches('button, .fx-button, .circle, .fx-login') ? 72 : 90
  return {
    element,
    host: element,
    radius,
    duration: Math.max(1.8, perimeter / pixelsPerSecond),
    dash: Math.min(length / perimeter * 1000, 250),
  }
}

export function useEdgeMotion(root: RefObject<HTMLDivElement | null>) {
  const [targets, setTargets] = useState<EdgeTarget[]>([])

  useEffect(() => {
    const container = root.current
    if (!container) return
    let current: HTMLElement[] = []
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)')

    function update(target: EventTarget | null, force = false) {
      // Portal children can interfere with React-managed text inside the signup form.
      if (target instanceof Element && target.closest('.signup-dialog')) target = null
      const next: HTMLElement[] = []
      let element = target instanceof Element ? target.closest<HTMLElement>(surfaces) : null
      while (element && container?.contains(element)) {
        const navigation = element.closest('.fx-navigation')
        const navBorder = element.matches('.fx-navigation')
        if ((!navigation && !navBorder) || (navBorder && window.matchMedia('(min-width: 1120px)').matches)) {
          next.push(element)
        }
        element = element.parentElement?.closest<HTMLElement>(surfaces) ?? null
      }
      if (!force && next.length === current.length && next.every((item, i) => item === current[i])) return
      current = next
      setTargets(next.map(measureEdge).filter((item): item is EdgeTarget => item !== null))
    }

    function enter(event: PointerEvent) {
      if (hover.matches && event.pointerType === 'mouse') update(event.target)
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === 'mouse') update(event.relatedTarget)
    }
    function resize() {
      if (current.length) update(current[0], true)
    }
    function reset() {
      current = []
      setTargets([])
    }

    container.addEventListener('pointerover', enter, { passive: true })
    container.addEventListener('pointerout', leave, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('blur', reset)
    hover.addEventListener('change', reset)
    return () => {
      container.removeEventListener('pointerover', enter)
      container.removeEventListener('pointerout', leave)
      window.removeEventListener('resize', resize)
      window.removeEventListener('blur', reset)
      hover.removeEventListener('change', reset)
    }
  }, [root])

  return targets
}
