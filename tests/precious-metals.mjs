import { testInstrument } from './instrument.mjs'

await testInstrument({
  port: 4185,
  name: 'Precious Metals',
  slug: 'precious-metals',
  symbols: ['XAU/USD', 'XAG/USD'],
  description: 'Explore gold and silver price movements.',
  meta: /gold and silver/,
  artwork: 'precious-metals-hero.webp',
  alternate: { name: 'Forex', slug: 'forex', symbol: 'EUR/USD' },
})
