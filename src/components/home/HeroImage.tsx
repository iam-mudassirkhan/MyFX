import { useState } from 'react'
import { heroMedia } from '../../data/homepage'

export function HeroImage() {
  const [unavailable, setUnavailable] = useState(false)
  return (
    <div className="fx-scene">
      {!unavailable && <img
        src={heroMedia.src}
        width={heroMedia.width}
        height={heroMedia.height}
        fetchPriority="high"
        alt="Crystal fox in a trading room with market charts"
        onError={() => setUnavailable(true)}
      />}
    </div>
  )
}
