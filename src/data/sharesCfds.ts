import type { Instrument } from '../types/instruments'

// The approved Apple and EUR/USD illustrations share the same relative candle pattern.
export { eurUsd as apple } from './forex'

export const sharesCfds = {
  name: 'Shares CFDs',
  heading: 'Trade globally.',
  description: 'Explore price movements of global company shares.',
  artwork: '/foxnance/shares-cfds-hero.webp',
  fallback: '/foxnance/shares.webp',
  alt: 'Three ascending black and silver metallic columns on a reflective surface',
  accountLink: '/#accounts',
  title: 'Shares CFDs Trading | Foxnance',
  meta: 'Explore price movements of global company shares with Foxnance. View Apple, Microsoft and Tesla examples and an illustrative Apple candlestick chart.',
}

export const instruments: Instrument[] = ['Apple', 'Microsoft', 'Tesla'].map((symbol) => ({
  symbol,
  market: sharesCfds.name,
  conditions: 'Pending confirmation',
}))
