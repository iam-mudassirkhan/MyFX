import type { Instrument } from '../types/instruments'
import { marketArtwork } from './marketArtwork'

// Both approved charts use the same illustrative pattern, without real prices.
export { eurUsd as xauUsd } from './forex'

export const preciousMetals = {
  name: 'Precious Metals',
  heading: 'Trade globally.',
  description: 'Explore gold and silver price movements.',
  ...marketArtwork('metals'),
  accountLink: '/accounts',
  title: 'Precious Metals | Gold and silver markets | Foxnance',
  meta: 'Explore gold and silver price movements with Foxnance. View XAU/USD and XAG/USD examples and an illustrative XAU/USD candlestick chart.',
}

export const instruments: Instrument[] = ['XAU/USD', 'XAG/USD'].map((symbol) => ({
  symbol,
  market: preciousMetals.name,
  conditions: 'Pending confirmation',
}))
