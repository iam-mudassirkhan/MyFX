import type { Instrument } from '../types/instruments'

// The approved WTI and EUR/USD illustrations share the same relative candle pattern.
export { eurUsd as wti } from './forex'

export const commodities = {
  name: 'Commodities',
  heading: 'Trade globally.',
  description: 'Explore energy and commodity markets.',
  artwork: '/foxnance/commodities-hero.webp',
  fallback: '/foxnance/commodities.webp',
  alt: 'Two black oil barrels with polished silver rims on a reflective surface',
  accountLink: '/#accounts',
  title: 'Commodities Trading | Foxnance',
  meta: 'Explore energy and commodity markets with Foxnance. View WTI, Brent and Natural Gas examples and an illustrative WTI candlestick chart.',
}

export const instruments: Instrument[] = ['WTI', 'Brent', 'Natural Gas'].map((symbol) => ({
  symbol,
  market: commodities.name,
  conditions: 'Pending confirmation',
}))
