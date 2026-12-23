import { academy } from './homepage'
import { toolArtwork } from './toolResources'
import { tradingBasicsPath } from '../routing'
import { lessonPath } from './academyCourse'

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
  artwork: ResourceArtwork
  availability: 'planned' | 'available'
  destination: string | null
}

export const academyHero = {
  name: 'Learn. Trade.',
  heading: 'Grow.',
  description: 'Discover educational resources for every stage of your trading journey.',
  artwork: academy.media,
} as const

export const academyBooksArtwork = {
  src: '/foxnance/academy-icon-basics.webp', width: 268, height: 220,
} as const

export const learningResources: readonly LearningResource[] = [
  {
    id: 'trading-basics',
    badge: 'FX',
    title: 'Trading basics',
    description: 'Learn market fundamentals.',
    artwork: academyBooksArtwork,
    availability: 'available',
    destination: tradingBasicsPath,
  },
  {
    id: 'technical-analysis',
    badge: 'CH',
    title: 'Technical analysis',
    description: 'Read charts and candlesticks.',
    artwork: toolArtwork('chart'),
    availability: 'available',
    destination: lessonPath('technical-analysis', 1),
  },
  {
    id: 'risk-management',
    badge: 'R',
    title: 'Risk management',
    description: 'Understand leverage and risk.',
    artwork: { src: '/foxnance/academy-icon-risk.webp', width: 179, height: 220 },
    availability: 'available',
    destination: lessonPath('risk-management', 1),
  },
  {
    id: 'market-terminology',
    badge: 'M',
    title: 'Market terminology',
    description: 'Explore trading concepts.',
    artwork: { src: '/foxnance/academy-icon-terminology.webp', width: 267, height: 220 },
    availability: 'available',
    destination: lessonPath('market-terminology', 1),
  },
  {
    id: 'fundamental-analysis',
    badge: 'A',
    title: 'Fundamental analysis',
    description: 'Understand economic events.',
    artwork: toolArtwork('globe'),
    availability: 'available',
    destination: lessonPath('fundamental-analysis', 1),
  },
  {
    id: 'market-psychology',
    badge: 'P',
    title: 'Market psychology',
    description: 'Build decision-making awareness.',
    artwork: { src: '/foxnance/academy-icon-psychology.webp', width: 249, height: 220 },
    availability: 'available',
    destination: lessonPath('market-psychology', 1),
  },
]
