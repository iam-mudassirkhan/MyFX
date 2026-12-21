import { GlassPanel } from '../ui/GlassPanel'
import { partnerships } from '../../data/partnerships'

type Partnership = (typeof partnerships)[number]

export function PartnershipCard({
  partnership,
  onLearnMore,
}: {
  partnership: Partnership
  onLearnMore: (partnership: Partnership) => void
}) {
  return (
    <GlassPanel className="fx-card partnership-card">
      <div className="partnership-card-art" aria-hidden="true">
        <img
          src={partnership.artwork.src}
          srcSet={partnership.artwork.srcSet}
          sizes="158px"
          width={partnership.artwork.width}
          height={partnership.artwork.height}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="partnership-card-copy">
        <h3 className={partnership.accent ? 'fx-red' : undefined}>{partnership.name}</h3>
        <p>{partnership.description}</p>
        <button
          className="partnership-learn"
          onClick={() => onLearnMore(partnership)}
          aria-label={'Learn more about ' + partnership.name}
        >
          {partnership.action}
        </button>
      </div>
    </GlassPanel>
  )
}
