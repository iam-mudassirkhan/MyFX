import { useEffect, useRef } from 'react'

const cardSelector = '.fx-card'
const mouseMotion = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export function useCardTilt(selector = cardSelector) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = root.current
    if (!container) return

    const enabled = window.matchMedia(mouseMotion)
    let card: HTMLElement | null = null
    let bounds: DOMRect | null = null
    let frame = 0
    let pointerX = 0
    let pointerY = 0

    function reset() {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      if (card) {
        delete card.dataset.tilting
        card.style.removeProperty('--card-tilt-x')
        card.style.removeProperty('--card-tilt-y')
      }
      card = null
      bounds = null
    }

    function update() {
      frame = 0
      if (!card || !bounds) return
      const x = Math.max(-1, Math.min(1, ((pointerX - bounds.left) / bounds.width) * 2 - 1))
      const y = Math.max(-1, Math.min(1, ((pointerY - bounds.top) / bounds.height) * 2 - 1))
      // Wide panels need a smaller angle to keep their edges close to the page.
      const angle = bounds.width > 700 ? 1.4 : 3
      card.style.setProperty('--card-tilt-x', `${-y * angle}deg`)
      card.style.setProperty('--card-tilt-y', `${x * angle}deg`)
    }

    function move(event: PointerEvent) {
      if (!enabled.matches || event.pointerType !== 'mouse' || event.buttons !== 0) {
        reset()
        return
      }
      const next = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null
      if (next !== card) {
        reset()
        if (!next || !container?.contains(next)) return
        const rect = next.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        card = next
        bounds = rect
        card.dataset.tilting = ''
      }
      if (!card) return
      pointerX = event.clientX
      pointerY = event.clientY
      if (!frame) frame = requestAnimationFrame(update)
    }

    function leave(event: PointerEvent) {
      if (card && !(event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) reset()
    }

    container.addEventListener('pointermove', move, { passive: true })
    container.addEventListener('pointerout', leave, { passive: true })
    container.addEventListener('pointercancel', reset)
    enabled.addEventListener('change', reset)
    window.addEventListener('blur', reset)
    window.addEventListener('resize', reset)
    window.addEventListener('scroll', reset, { passive: true, capture: true })
    return () => {
      reset()
      container.removeEventListener('pointermove', move)
      container.removeEventListener('pointerout', leave)
      container.removeEventListener('pointercancel', reset)
      enabled.removeEventListener('change', reset)
      window.removeEventListener('blur', reset)
      window.removeEventListener('resize', reset)
      window.removeEventListener('scroll', reset, true)
    }
  }, [selector])

  return root
}
