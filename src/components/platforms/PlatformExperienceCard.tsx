import type { TradingPlatform } from '../../data/tradingPlatforms'
import { GlassPanel } from '../ui/GlassPanel'
import { SiteLink } from '../ui/SiteLink'

export function PlatformExperienceCard({ platform }: { platform: TradingPlatform }) {
  return (
    <GlassPanel className="glass-panel--raised platform-experience">
      <div className="platform-experience-art">
        <img
          src={platform.artwork}
          alt={platform.artworkAlt}
          width={platform.artworkWidth}
          height={platform.artworkHeight}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="platform-experience-copy">
        <h3>{platform.name}</h3>
        <p>{platform.description}</p>
        <SiteLink className="fx-button fx-outline" href="#platform-access">
          Platform information
        </SiteLink>
      </div>
    </GlassPanel>
  )
}
