import { academy } from './homepage'
import { marketingArtwork } from './partnerships'

interface ResourceArtwork {
  src: string
  width: number
  height: number
}

interface LearningResource {
  id: string
  badge: string
  title: string
  description: string
  artwork: ResourceArtwork | null
  availability: 'planned'
  destination: string | null
}

export const academyHero = {
  name: 'Learn. Trade.',
  heading: 'Grow.',
  description: 'Discover educational resources for every stage of your trading journey.',
  artwork: academy.media,
} as const

export const learningResources: readonly LearningResource[] = [
  {
    id: 'trading-basics',
    badge: 'FX',
    title: 'Trading basics',
    description: 'Learn market fundamentals.',
    artwork: { src: '/foxnance/academy-books.webp', width: 430, height: 275 },
    availability: 'planned',
    destination: null,
  },
  {
    id: 'technical-analysis',
    badge: 'CH',
    title: 'Technical analysis',
    description: 'Read charts and candlesticks.',
    artwork: marketingArtwork,
    availability: 'planned',
    destination: null,
  },
  {
    id: 'risk-management',
    badge: 'R',
    title: 'Risk management',
    description: 'Understand leverage and risk.',
    artwork: { src: '/foxnance/academy-risk.webp', width: 160, height: 90 },
    availability: 'planned',
    destination: null,
  },
  {
    id: 'market-terminology',
    badge: 'M',
    title: 'Market terminology',
    description: 'Explore trading concepts.',
    artwork: null,
    availability: 'planned',
    destination: null,
  },
  {
    id: 'fundamental-analysis',
    badge: 'A',
    title: 'Fundamental analysis',
    description: 'Understand economic events.',
    artwork: { src: '/foxnance/academy-globe.webp', width: 160, height: 90 },
    availability: 'planned',
    destination: null,
  },
  {
    id: 'market-psychology',
    badge: 'P',
    title: 'Market psychology',
    description: 'Build decision-making awareness.',
    artwork: { src: '/foxnance/academy-psychology.webp', width: 160, height: 90 },
    availability: 'planned',
    destination: null,
  },
]
