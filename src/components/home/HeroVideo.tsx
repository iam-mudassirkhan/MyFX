import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  function play() {
    const video = ref.current
    if (!video) return
    if (!video.hasAttribute('src')) video.src = '/foxnance/fox-hero.mp4'
    video.muted = true
    void video.play().catch(() => setPlaying(false))
  }
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const video = ref.current!
    const sync = () => {
      if (motion.matches) video.pause()
      else play()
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
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
        poster="/foxnance/fox-hero.webp"
        hidden={failed}
      />
      {!failed && (
        <button
          className="fx-motion"
          aria-label={playing ? 'Pause animation' : 'Play animation'}
          onClick={() => (playing ? ref.current?.pause() : play())}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
      )}
    </div>
  )
}
