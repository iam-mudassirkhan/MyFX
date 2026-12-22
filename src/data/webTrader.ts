import { webTraderPath } from '../routing'

export const webTrader = {
  id: 'webtrader',
  path: webTraderPath,
  name: 'Foxnance WebTrader',
  heading: 'Trade your way.',
  description: 'Explore the planned browser-based platform for desktop and mobile.',
  artwork: '/foxnance/home-icons/webtrader-devices.webp',
  artworkWidth: 600,
  artworkHeight: 420,
  alt: 'Illustrative Foxnance WebTrader desktop and mobile displays',
  availability: 'pending',
  integration: 'pending',
  accessUrl: null as string | null,
} as const
