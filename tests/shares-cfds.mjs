import { testInstrument } from './instrument.mjs'

await testInstrument({
  port: 4190,
  name: 'Shares CFDs',
  title: 'Shares CFDs Trading | Foxnance',
  slug: 'shares-cfds',
  symbols: ['Apple', 'Microsoft', 'Tesla'],
  description: 'Explore price movements of global company shares.',
  meta: /price movements of global company shares/,
  artwork: 'home-icons/shares.webp',
  alternate: { name: 'Commodities', slug: 'commodities', symbol: 'WTI' },
  mobileWidths: [320, 360, 375, 412, 430, 540, 600, 390],
  desktopWidths: [2560, 1920, 1366, 1280, 1024, 820, 768, 1440],
})
