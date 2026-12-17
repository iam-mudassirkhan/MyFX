import { Layers3, Search, MonitorSmartphone, ChartNoAxesCombined, ArrowUpRight } from 'lucide-react'
import type { OpenDialog } from '../types/markets'

const features = [
  {
    Icon: Layers3,
    title: 'Market diversity',
    body: 'Explore six asset classes side by side.',
    action: null,
  },
  {
    Icon: Search,
    title: 'Instrument search',
    body: 'Find a market by name or symbol.',
    action: 'instruments',
  },
  {
    Icon: MonitorSmartphone,
    title: 'Web platform',
    body: 'Build a watchlist on any screen.',
    action: 'platform',
  },
  {
    Icon: ChartNoAxesCombined,
    title: 'Market insights',
    body: 'Compare daily gains and losses.',
    action: 'insights',
  },
] as const

export function Features({ open }: { open: OpenDialog }) {
  return (
    <section
      aria-label="Market tools"
      className="features wrap grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
    >
      {features.map(({ Icon, title, body, action }) => {
        const copy = (
          <>
            <Icon size={29} strokeWidth={1.6} />
            <h3>
              {title}
              <ArrowUpRight size={15} />
            </h3>
            <p>{body}</p>
          </>
        )
        return action ? (
          <button key={title} onClick={() => open({ type: action })}>
            {copy}
          </button>
        ) : (
          <a href="#markets" key={title}>
            {copy}
          </a>
        )
      })}
    </section>
  )
}
