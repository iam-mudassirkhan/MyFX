import { useEffect, useRef, useState } from 'react'

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const video = ref.current!
    const sync = () => {
      video.autoplay = !motion.matches
      if (motion.matches) {
        video.pause()
        return
      }

      video.defaultMuted = true
      video.muted = true
      if (!video.hasAttribute('src')) {
        video.src = '/foxnance/fox-hero.mp4'
        return
      }

      // Resume when reduced motion is turned off after the source has been loaded.
      void video.play().catch(() => {
        // Keep the poster if the browser blocks playback.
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
        preload="metadata"
        onError={() => setFailed(true)}
        poster="/foxnance/fox-hero.webp"
        hidden={failed}
      />
    </div>
  )
}
