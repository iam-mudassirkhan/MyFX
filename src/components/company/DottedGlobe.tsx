import { useEffect, useRef } from 'react'

// Latitude rings give the points a consistent spacing on the sphere.
const points = Array.from({ length: 19 }, (_, row) => {
  const latitude = (row + 1) * Math.PI / 20
  const count = Math.max(8, Math.round(44 * Math.sin(latitude)))
  return Array.from({ length: count }, (_, column) => {
    const longitude = (column + (row % 2) * 0.5) * Math.PI * 2 / count
    return { x: Math.sin(latitude) * Math.cos(longitude), y: Math.cos(latitude), z: Math.sin(latitude) * Math.sin(longitude) }
  })
}).flat()

export function DottedGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const brandRed = getComputedStyle(canvas).getPropertyValue('--brand-red').trim()
    let width = 0, height = 0, angle = 0.35, frame = 0, previous = 0, visible = true

    function draw() {
      if (!context || !width || !height) return
      const cx = width / 2, cy = height / 2
      const radius = Math.min(width * 0.42, height * 0.44)
      context.clearRect(0, 0, width, height)
      const glow = context.createRadialGradient(cx, cy, 0, cx, cy, radius)
      glow.addColorStop(0, brandRed + '40')
      glow.addColorStop(0.55, brandRed + '24')
      glow.addColorStop(1, brandRed + '00')
      context.fillStyle = glow
      context.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)

      const sin = Math.sin(angle), cos = Math.cos(angle)
      const projected = points.map((point) => ({
        x: point.x * cos + point.z * sin,
        y: point.y,
        z: -point.x * sin + point.z * cos,
      }))
      for (const point of projected) {
        const depth = (point.z + 1) / 2
        const alpha = point.z < 0 ? 0.10 + depth * 0.18 : 0.38 + depth * 0.57
        const dot = Math.max(0.75, radius * 0.009) * (0.65 + depth * 0.5)
        context.beginPath()
        context.ellipse(cx + point.x * radius, cy - point.y * radius, dot * (0.45 + Math.abs(point.z) * 0.55), dot, 0, 0, Math.PI * 2)
        context.fillStyle = `rgba(255, 255, 255, ${alpha})`
        context.fill()
      }
    }

    function tick(time: number) {
      if (!visible || motion.matches || document.hidden) { frame = 0; previous = 0; return }
      if (previous) angle = (angle + Math.min(time - previous, 50) * Math.PI * 2 / 24000) % (Math.PI * 2)
      previous = time
      draw()
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      frame = 0
      previous = 0
      draw()
      if (visible && !motion.matches && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function resize() {
      if (!canvas || !context) return
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    }
    const resizeObserver = new ResizeObserver(resize)
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    resizeObserver.observe(canvas)
    intersection.observe(canvas)
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    resize()
    sync()
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersection.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return <canvas ref={canvasRef} className="company-dotted-globe" role="img" aria-label="Rotating white dotted globe with a subtle red glow" />
}
