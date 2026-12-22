import { testInstrument } from './instrument.mjs'

await testInstrument({
  port: 4184,
  name: 'Forex',
  slug: 'forex',
  symbols: ['EUR/USD', 'GBP/USD', 'USD/JPY'],
  description: 'Explore major, minor and exotic currency pairs.',
  meta: /currency pairs/,
  artwork: 'home-icons/forex.webp',
  alternate: { name: 'Precious Metals', slug: 'precious-metals', symbol: 'XAU/USD' },
})
