import { webTraderPath } from '../routing'

export const webTrader = {
  id: 'webtrader',
  path: webTraderPath,
  name: 'Foxnance WebTrader',
  heading: 'Trade your way.',
  description: 'Explore the planned browser-based platform for desktop and mobile.',
  artwork: '/foxnance/webtrader-devices.webp',
  artworkWidth: 1000,
  artworkHeight: 618,
  alt: 'Illustrative Foxnance WebTrader desktop and mobile displays',
  availability: 'pending',
  integration: 'pending',
  accessUrl: null as string | null,
} as const
