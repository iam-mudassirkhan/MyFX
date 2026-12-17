import { useLayoutEffect, useRef, type PointerEvent, type MouseEvent } from 'react'
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { turntablePose } from '../components/markets/turntable'

gsap.registerPlugin(CustomEase)
const glide = CustomEase.create('marketGlide', '0.36,0.08,0.24,1')

type Drag = {
  id: number
  x: number
  y: number
  start: number
  width: number
  direction: number
  time: number
  moved: boolean
}

// Keep one continuous position, including between the last card and the first.
function distance(delta: number, count: number) {
  return delta - Math.round(delta / count) * count
}

export function useSwipe(index: number, count: number, select: (index: number) => void) {
  const rail = useRef<HTMLDivElement>(null)
  const base = useRef<SVGGElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const motion = useRef({ position: index, marker: index })
  const drag = useRef<Drag | null>(null)
  const suppress = useRef(false)
  const controller = useRef<{ seek: (value: number) => void; settle: (to: number) => void } | null>(
    null,
  )

  useLayoutEffect(() => {
    const cards = Array.from(rail.current!.querySelectorAll<HTMLElement>('.market-item'))
    const lights = cards.map((card) => card.querySelector<HTMLElement>('.market-ring')!)
    const platform = base.current!
    const cursor = marker.current!
    const compact = matchMedia('(max-width:700px)')
    const reduced = matchMedia('(prefers-reduced-motion:reduce)')
    const state = motion.current
    let target = state.marker
    let dragging = false
    function draw() {
      const mobile = compact.matches
      // The projected disc rotates about its own axis. Its outline stays fixed.
      platform.setAttribute('transform', 'rotate(' + (state.position * 360) / count + ')')
      const cardToRadius = mobile ? (0.36 * 0.94) / 0.485 : (0.1985 * 0.86) / 0.448
      const height = mobile ? 0.44 : 0.9
      cards.forEach((card, i) => {
        const { x, y, scale, angle, rear } = turntablePose(i - state.position, mobile)
        card.style.transform = `translate3d(${x}%,${y}%,0) scale(${scale}) perspective(900px) rotateY(${angle}deg)`
        card.style.zIndex = String(Math.round(100 * scale - rear * 40))
        card.style.opacity = String(1 - rear * (mobile ? 0.05 : 0.55))

        // Keep each highlight on the silver lip until its seat turns away.
        const radius = Math.abs(x / 100) * cardToRadius
        const rimDrop = (mobile ? 2.2 : 4.4) * radius ** 3.5
        const lift = ((mobile ? 2.5 : 5) - rimDrop - y * height) / (scale * height)
        lights[i].style.opacity = String(Math.max(0, 1 - rear * 2))
        lights[i].style.transform = 'translateY(' + (lift - 50) + '%)'
      })
      cursor.style.transform = 'translate3d(' + state.marker * 100 + '%,0,0)'
    }
    function settle(to: number) {
      const release = dragging || gsap.isTweening(state)
      dragging = false
      target = to
      const shortest = distance(to - state.position, count)
      const delta = shortest === -count / 2 ? -shortest : shortest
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
        duration: release ? 0.42 : 0.5 + Math.min(Math.abs(delta), 3) * 0.22,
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
    const rail = event.currentTarget
    const width = rail.querySelector<HTMLElement>('.market-item')!.offsetWidth
    // On a turntable the back row travels the other way under the finger.
    const bounds = rail.getBoundingClientRect()
    const onRear =
      matchMedia('(max-width:700px)').matches && event.clientY < bounds.top + bounds.height * 0.45
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: motion.current.position,
      width,
      direction: onRear ? -1 : 1,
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
    controller.current?.seek(d.start + Math.max(-1, Math.min(1, (dx * d.direction) / d.width)))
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
    if (commit) select((index + Math.sign(dx) * d.direction + count) % count)
    else controller.current?.settle(index)
  }
  function click(event: MouseEvent) {
    if (suppress.current && event.detail > 0) event.stopPropagation()
    suppress.current = false
  }
  return {
    rail,
    base,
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
