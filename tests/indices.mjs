import { testInstrument } from './instrument.mjs'

await testInstrument({
  port: 4186,
  name: 'Indices',
  title: 'Indices Trading | Foxnance',
  slug: 'indices',
  symbols: ['US 500', 'NAS 100', 'GER 40'],
  description: 'Explore major global stock indices.',
  meta: /major global stock indices/,
  artwork: 'home-icons/indices.webp',
  alternate: { name: 'Precious Metals', slug: 'precious-metals', symbol: 'XAU/USD' },
  mobileWidths: [320, 360, 375, 412, 430, 540, 600, 390],
  desktopWidths: [2560, 1920, 1366, 1280, 1024, 820, 768, 1440],
})
