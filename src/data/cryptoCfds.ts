import type { Instrument } from '../types/instruments'

// The approved BTC/USD illustration uses the same relative candle pattern.
export { eurUsd as btcUsd } from './forex'

export const cryptoCfds = {
  name: 'Cryptocurrency CFDs',
  heading: 'Trade globally.',
  description: 'Explore digital asset price movements.',
  artwork: '/foxnance/crypto-cfds-hero.webp',
  fallback: '/foxnance/crypto.webp',
  alt: 'A polished dark metallic Bitcoin coin above a reflective black surface',
  accountLink: '/#accounts',
  title: 'Crypto CFDs Trading | Foxnance',
  meta: 'Explore cryptocurrency CFDs with Foxnance. View BTC/USD and ETH/USD examples and an illustrative BTC/USD candlestick chart.',
}

export const instruments: Instrument[] = ['BTC/USD', 'ETH/USD'].map((symbol) => ({
  symbol,
  market: cryptoCfds.name,
  conditions: 'Pending confirmation',
}))
