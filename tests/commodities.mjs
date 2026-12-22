import { testInstrument } from './instrument.mjs'

await testInstrument({
  port: 4187,
  name: 'Commodities',
  title: 'Commodities Trading | Foxnance',
  slug: 'commodities',
  symbols: ['WTI', 'Brent', 'Natural Gas'],
  description: 'Explore energy and commodity markets.',
  meta: /energy and commodity markets/,
  artwork: 'home-icons/commodities.webp',
  alternate: { name: 'Indices', slug: 'indices', symbol: 'US 500' },
  mobileWidths: [320, 360, 375, 412, 430, 540, 600, 390],
  desktopWidths: [2560, 1920, 1366, 1280, 1024, 820, 768, 1440],
})
