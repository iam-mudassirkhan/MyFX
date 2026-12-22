import { testInstrument } from './instrument.mjs'

await testInstrument({
  port: 4191,
  name: 'Cryptocurrency CFDs',
  navigationName: 'Crypto CFDs',
  title: 'Crypto CFDs Trading | Foxnance',
  slug: 'crypto-cfds',
  symbols: ['BTC/USD', 'ETH/USD'],
  description: 'Explore digital asset price movements.',
  meta: /cryptocurrency CFDs/,
  artwork: 'home-icons/crypto.webp',
  alternate: { name: 'Shares CFDs', slug: 'shares-cfds', symbol: 'Apple' },
  mobileWidths: [320, 360, 375, 412, 430, 540, 600, 390],
  desktopWidths: [2560, 1920, 1366, 1280, 1024, 820, 768, 1440],
})
