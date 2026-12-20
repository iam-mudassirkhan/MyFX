import { useEffect, useRef, useState } from 'react'

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const video = ref.current!
    const sync = () => {
      if (motion.matches) {
        video.pause()
        return
      }
      if (!video.hasAttribute('src')) video.src = '/foxnance/fox-hero.mp4'
      video.muted = true
      void video.play().catch(() => {
        if (!motion.matches) setFailed(true)
      })
    }
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])
  return (
    <div className="fx-scene">
      <img
        src="/foxnance/fox-hero.webp"
        width="1024"
        height="576"
        fetchPriority="high"
        alt="Metallic fox beside a candlestick chart"
      />
      <video
        aria-hidden="true"
        ref={ref}
        muted
        playsInline
        loop
        preload="none"
        onError={() => setFailed(true)}
        poster="/foxnance/fox-hero.webp"
        hidden={failed}
      />
    </div>
  )
}
