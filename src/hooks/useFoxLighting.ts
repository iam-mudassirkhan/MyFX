import { useLayoutEffect, type RefObject } from 'react'
import gsap from 'gsap'

export function useFoxLighting(section: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const hero = section.current!
    const art = hero.querySelector<HTMLElement>('.fox')!
    const light = art.querySelector<HTMLElement>('.fox-light')!
    const studio = hero.querySelector<HTMLElement>('.studio')!
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference) and (forced-colors: none)', () => {
      const softness = { duration: 0.48, ease: 'power2.out' }
      const horizontal = gsap.quickTo(light, '--light-x', softness)
      const vertical = gsap.quickTo(light, '--light-y', softness)
      const intensity = gsap.quickTo(light, 'opacity', { duration: 0.36, ease: 'sine.out' })
      const backdrop = gsap.quickTo(studio, 'xPercent', { duration: 0.85, ease: 'power2.out' })
      const clamp = gsap.utils.clamp(0, 1)
      // A single low-intensity pass on entry hands control to the pointer immediately.
      const entry = gsap
        .timeline({ paused: true })
        .fromTo(
          light,
          { '--light-x': 0.15, '--light-y': 0.62 },
          { '--light-x': 0.83, '--light-y': 0.14, duration: 1.85, ease: 'sine.inOut' },
        )
        .to(light, { opacity: 0.48, duration: 0.85, ease: 'sine.inOut' }, 0)
        .to(light, { opacity: 0, duration: 1, ease: 'sine.inOut' }, 0.85)
      const image = art.querySelector('img')!
      const start = () => entry.play()
      if (image.complete) start()
      else image.addEventListener('load', start, { once: true })

      // Allow a short tap to catch the light even if the finger lifts within one frame.
      const release = gsap.delayedCall(0.22, reset).pause()
      function move(event: PointerEvent) {
        if (!event.isPrimary) return
        const box = art.getBoundingClientRect()
        const x = (event.clientX - box.left) / box.width
        const y = (event.clientY - box.top) / box.height
        if (event.pointerType === 'touch' && (y < 0 || y > 1)) return
        image.removeEventListener('load', start)
        entry.pause()
        release.pause()
        // Let the light taper off across the copy instead of sticking to the silhouette.
        const proximity = clamp(1.3 - Math.abs(x - 0.5) * 1.35)
        horizontal(clamp((x - 0.18) / 0.62))
        vertical(clamp((y - 0.04) / 0.8))
        intensity(proximity * 0.8)
        backdrop((clamp(x) - 0.5) * 1.6)
      }
      function reset() {
        intensity(0)
        backdrop(0)
      }
      function leave(event: PointerEvent) {
        if (event.pointerType === 'touch') release.restart(true)
        else reset()
      }
      function lift(event: PointerEvent) {
        if (event.pointerType !== 'mouse') leave(event)
      }
      hero.addEventListener('pointermove', move)
      hero.addEventListener('pointerdown', move)
      hero.addEventListener('pointerleave', leave)
      hero.addEventListener('pointerup', lift)
      hero.addEventListener('pointercancel', reset)
      window.addEventListener('blur', reset)
      return () => {
        image.removeEventListener('load', start)
        hero.removeEventListener('pointermove', move)
        hero.removeEventListener('pointerdown', move)
        hero.removeEventListener('pointerleave', leave)
        hero.removeEventListener('pointerup', lift)
        hero.removeEventListener('pointercancel', reset)
        window.removeEventListener('blur', reset)
      }
    })
    return () => media.revert()
  }, [section])
}
