import { useEffect, useRef, useState } from 'react'
import { heroMedia } from '../../data/homepage'

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const video = ref.current!
    const resume = () => {
      if (motion.matches || document.hidden || !video.paused || video.error || !video.hasAttribute('src')) return
      void video.play().catch(() => {
        // The poster remains available if autoplay is blocked.
      })
    }
    const sync = () => {
      video.autoplay = !motion.matches
      if (motion.matches) {
        video.pause()
        return
      }

      video.defaultMuted = true
      video.muted = true
      if (!video.hasAttribute('src')) video.src = heroMedia.video

      // Request playback after assigning the source, including in WebKit.
      resume()
    }
    sync()
    video.addEventListener('pause', resume)
    document.addEventListener('visibilitychange', resume)
    motion.addEventListener('change', sync)
    return () => {
      video.removeEventListener('pause', resume)
      document.removeEventListener('visibilitychange', resume)
      motion.removeEventListener('change', sync)
    }
  }, [])
  return (
    <div className="fx-scene">
      <img
        src={heroMedia.poster}
        width={heroMedia.width}
        height={heroMedia.height}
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
        poster={heroMedia.poster}
        hidden={failed}
      />
    </div>
  )
}
