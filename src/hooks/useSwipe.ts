import { useRef, type TouchEvent } from 'react'

export function useSwipe(move: (step: number) => void) {
  const origin = useRef<[number, number] | null>(null)
  return {
    onTouchStart(event: TouchEvent) {
      const point = event.touches[0]
      origin.current = event.touches.length === 1 ? [point.clientX, point.clientY] : null
    },
    onTouchCancel() {
      origin.current = null
    },
    onTouchEnd(event: TouchEvent) {
      if (!origin.current) return
      const point = event.changedTouches[0]
      const x = point.clientX - origin.current[0],
        y = point.clientY - origin.current[1]
      origin.current = null
      if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.4) move(x < 0 ? 1 : -1)
    },
  }
}
