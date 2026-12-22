import type { Instrument } from '../types/instruments'
import { marketArtwork } from './marketArtwork'

// The approved Apple and EUR/USD illustrations share the same relative candle pattern.
export { eurUsd as apple } from './forex'

export const sharesCfds = {
  name: 'Shares CFDs',
  heading: 'Trade globally.',
  description: 'Explore price movements of global company shares.',
  ...marketArtwork('shares'),
  accountLink: '/accounts',
  title: 'Shares CFDs Trading | Foxnance',
  meta: 'Explore price movements of global company shares with Foxnance. View Apple, Microsoft and Tesla examples and an illustrative Apple candlestick chart.',
}

export const instruments: Instrument[] = ['Apple', 'Microsoft', 'Tesla'].map((symbol) => ({
  symbol,
  market: sharesCfds.name,
  conditions: 'Pending confirmation',
}))
