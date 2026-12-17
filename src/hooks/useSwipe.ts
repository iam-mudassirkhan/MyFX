import { useLayoutEffect, useRef, type PointerEvent, type MouseEvent } from 'react'
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(CustomEase)
const glide = CustomEase.create('marketGlide', '0.27,0.12,0.18,1')

type Drag = {
  id: number
  x: number
  y: number
  start: number
  width: number
  time: number
  moved: boolean
}

// Keep one continuous position, including between the last card and the first.
function distance(delta: number, count: number) {
  return delta - Math.round(delta / count) * count
}

export function useSwipe(index: number, count: number, select: (index: number) => void) {
  const rail = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const motion = useRef({ position: index, marker: index })
  const drag = useRef<Drag | null>(null)
  const suppress = useRef(false)
  const controller = useRef<{ seek: (value: number) => void; settle: (to: number) => void } | null>(
    null,
  )

  useLayoutEffect(() => {
    const cards = Array.from(rail.current!.querySelectorAll<HTMLElement>('.market-item'))
    const cursor = marker.current!
    const compact = matchMedia('(max-width:700px)')
    const reduced = matchMedia('(prefers-reduced-motion:reduce)')
    const state = motion.current
    let target = state.marker
    let dragging = false
    function draw() {
      const mobile = compact.matches
      cards.forEach((card, i) => {
        const offset = distance(i - state.position, count)
        const depth = Math.abs(offset)
        const near = Math.min(1, depth)
        const far = Math.max(0, depth - 1)
        const side = Math.sign(offset)
        // Keep the gaps even as the cards turn away from the centre.
        const x = side * (near * (mobile ? 89 : 97) + far * 82)
        const scale = 1 - near * (mobile ? 0.32 : 0.17) - far * 0.055
        const opacity = 1 - Math.min(1, Math.max(0, depth - (mobile ? 1 : 2)) * 1.65)
        const y = -depth * 3.1
        const angle = -side * (near * 7 + far * 6)
        card.style.transform = `translate3d(${x}%,${y}%,0) scale(${scale}) perspective(900px) rotateY(${angle}deg)`
        card.style.opacity = String(opacity)
        card.style.visibility = opacity === 0 ? 'hidden' : 'visible'
        card.style.zIndex = String(Math.round(100 - depth * 20))
      })
      cursor.style.transform = 'translate3d(' + state.marker * 100 + '%,0,0)'
    }
    function settle(to: number) {
      const release = dragging || gsap.isTweening(state)
      dragging = false
      target = to
      const delta = distance(to - state.position, count)
      gsap.killTweensOf(state)
      if (reduced.matches || Math.abs(delta) < 0.001) {
        state.position = state.position + delta
        state.marker = to
        draw()
        return
      }
      gsap.to(state, {
        position: state.position + delta,
        marker: to,
        duration: release ? 0.37 : 0.46 + Math.min(Math.abs(delta), 3) * 0.09,
        ease: release ? 'power2.out' : glide,
        onUpdate: draw,
      })
    }
    function seek(value: number) {
      if (!dragging) gsap.killTweensOf(state)
      dragging = true
      state.position = value
      state.marker = Math.min(count - 1, Math.max(0, target + distance(value - target, count)))
      draw()
    }
    function preference() {
      settle(target)
    }
    controller.current = { seek, settle }
    draw()
    compact.addEventListener('change', draw)
    reduced.addEventListener('change', preference)
    return () => {
      gsap.killTweensOf(state)
      compact.removeEventListener('change', draw)
      reduced.removeEventListener('change', preference)
      controller.current = null
    }
  }, [count])
  useLayoutEffect(() => {
    controller.current?.settle(index)
  }, [index])

  function down(event: PointerEvent<HTMLDivElement>) {
    suppress.current = false
    if (!event.isPrimary || event.button !== 0) return
    const width = event.currentTarget.querySelector<HTMLElement>('.market-item')!.offsetWidth
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: motion.current.position,
      width,
      time: event.timeStamp,
      moved: false,
    }
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || event.pointerId !== d.id) return
    if (event.pointerType === 'mouse' && !event.buttons) {
      end(event)
      return
    }
    const dx = d.x - event.clientX
    if (!d.moved) {
      if (Math.abs(dx) < 6) return
      if (Math.abs(dx) < Math.abs(event.clientY - d.y)) {
        drag.current = null
        return
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      d.moved = true
      suppress.current = true
      event.currentTarget.dataset.dragging = 'true'
    }
    controller.current?.seek(d.start + Math.max(-1, Math.min(1, dx / d.width)))
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    // Touch starts with implicit capture on the button. Its release bubbles when the rail takes over.
    if (event.type === 'lostpointercapture' && event.target !== event.currentTarget) return
    const d = drag.current
    if (!d || event.pointerId !== d.id) return
    drag.current = null
    delete event.currentTarget.dataset.dragging
    if (!d.moved) return
    const dx = d.x - event.clientX
    const flick = Math.abs(dx) > 16 && Math.abs(dx) / (event.timeStamp - d.time) > 0.42
    const commit = event.type === 'pointerup' && (flick || Math.abs(dx) > d.width * 0.22)
    if (commit) select((index + Math.sign(dx) + count) % count)
    else controller.current?.settle(index)
  }
  function click(event: MouseEvent) {
    if (suppress.current && event.detail > 0) event.stopPropagation()
    suppress.current = false
  }
  return {
    rail,
    marker,
    events: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onClickCapture: click,
    },
  }
}
