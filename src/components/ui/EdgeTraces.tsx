import { type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { EdgeTarget } from '../../hooks/useEdgeMotion'

export function EdgeTraces({ targets }: { targets: EdgeTarget[] }) {
  return targets.map(({ host, radius, duration, dash }, index) =>
    createPortal(
      <svg
        className="fx-edge-trace"
        aria-hidden="true"
        focusable="false"
        style={{ '--edge-duration': `${duration}s` } as CSSProperties}
      >
        {[
          { length: dash, opacity: 0.24 },
          { length: dash * 0.8, opacity: 0.5 },
          { length: dash * 0.6, opacity: 1 },
        ].map(({ length, opacity }) => (
          <rect
            key={opacity}
            x="1"
            y="1"
            rx={radius}
            pathLength="1000"
            strokeDasharray={`${length} ${1000 - length}`}
            strokeOpacity={opacity}
          />
        ))}
      </svg>,
      host,
      String(index),
    ),
  )
}
