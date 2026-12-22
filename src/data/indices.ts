import type { Instrument } from '../types/instruments'
import { marketArtwork } from './marketArtwork'

// The approved US 500 and EUR/USD illustrations share the same relative candle pattern.
export { eurUsd as us500 } from './forex'

export const indices = {
  name: 'Indices',
  heading: 'Trade globally.',
  description: 'Explore major global stock indices.',
  ...marketArtwork('indices'),
  accountLink: '/accounts',
  title: 'Indices Trading | Foxnance',
  meta: 'Explore major global stock indices with Foxnance. View US 500, NAS 100 and GER 40 examples and an illustrative US 500 candlestick chart.',
}

export const instruments: Instrument[] = ['US 500', 'NAS 100', 'GER 40'].map((symbol) => ({
  symbol,
  market: indices.name,
  conditions: 'Pending confirmation',
}))
