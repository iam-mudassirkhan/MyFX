import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import '../../styles/glass-panel.css'

// A stable surface for wide content. Only the light follows the pointer.
export function GlassPanel({
  children,
  className = '',
  id,
  tabIndex,
  interactive = true,
}: {
  children: ReactNode
  className?: string
  id?: string
  tabIndex?: number
  interactive?: boolean
}) {
  const panel = useRef<HTMLDivElement>(null)
  const bounds = useRef<DOMRect | null>(null)
  const frame = useRef(0)
  const point = useRef({ x: 0, y: 0 })

  function reset() {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    bounds.current = null
    panel.current?.style.removeProperty('--spot-x')
    panel.current?.style.removeProperty('--spot-y')
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function enter(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType === 'mouse' &&
      matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches
    ) {
      bounds.current = event.currentTarget.getBoundingClientRect()
    }
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!bounds.current || event.pointerType !== 'mouse' || event.buttons !== 0) return
    point.current = {
      x: event.clientX - bounds.current.left,
      y: event.clientY - bounds.current.top,
    }
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        panel.current?.style.setProperty('--spot-x', point.current.x + 'px')
        panel.current?.style.setProperty('--spot-y', point.current.y + 'px')
      })
    }
  }

  return (
    <div
      ref={panel}
      id={id}
      tabIndex={tabIndex}
      className={'glass-panel ' + (interactive ? '' : 'glass-panel--static ') + className}
      onPointerEnter={interactive ? enter : undefined}
      onPointerMove={interactive ? move : undefined}
      onPointerLeave={interactive ? reset : undefined}
      onPointerCancel={interactive ? reset : undefined}
    >
      {children}
    </div>
  )
}
