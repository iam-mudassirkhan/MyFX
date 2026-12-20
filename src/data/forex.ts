import type { Candle, Instrument } from '../types/instruments'

export const forex = {
  name: 'Forex',
  heading: 'Trade globally.',
  description: 'Explore major, minor and exotic currency pairs.',
  artwork: '/foxnance/forex-coins.webp',
  alt: 'Metallic US dollar and euro coins reflected on a black surface',
  accountLink: '/#accounts',
  title: 'Forex | Currency pairs and illustrative EUR/USD chart | Foxnance',
  meta: 'Explore major, minor and exotic currency pairs with Foxnance. View example instruments and an illustrative EUR/USD candlestick chart.',
}

export const instruments: Instrument[] = ['EUR/USD', 'GBP/USD', 'USD/JPY'].map((symbol) => ({
  symbol,
  market: forex.name,
  conditions: 'Pending confirmation',
}))

// Relative OHLC units follow the approved illustration. These are not quoted prices.
export const eurUsd: Candle[] = [
  { open: 38, high: 48, low: 14, close: 25 },
  { open: 26, high: 36, low: 0, close: 11 },
  { open: 12, high: 22, low: 0, close: 8 },
  { open: 11, high: 48, low: 0, close: 38 },
  { open: 37, high: 53, low: 26, close: 43 },
  { open: 43, high: 53, low: 28, close: 39 },
  { open: 39, high: 77, low: 28, close: 67 },
  { open: 66, high: 111, low: 55, close: 101 },
  { open: 101, high: 111, low: 83, close: 94 },
  { open: 95, high: 105, low: 66, close: 77 },
  { open: 77, high: 96, low: 66, close: 86 },
  { open: 85, high: 99, low: 74, close: 89 },
  { open: 89, high: 99, low: 47, close: 58 },
  { open: 59, high: 69, low: 29, close: 40 },
  { open: 40, high: 72, low: 29, close: 62 },
  { open: 61, high: 89, low: 50, close: 79 },
  { open: 79, high: 89, low: 61, close: 72 },
  { open: 72, high: 96, low: 61, close: 86 },
  { open: 85, high: 134, low: 74, close: 124 },
  { open: 123, high: 146, low: 112, close: 136 },
  { open: 136, high: 146, low: 105, close: 116 },
  { open: 117, high: 127, low: 102, close: 113 },
  { open: 113, high: 136, low: 102, close: 126 },
  { open: 126, high: 136, low: 96, close: 107 },
  { open: 108, high: 118, low: 66, close: 77 },
  { open: 77, high: 95, low: 66, close: 85 },
  { open: 84, high: 119, low: 73, close: 109 },
  { open: 106, high: 120, low: 97, close: 110 },
  { open: 110, high: 120, low: 98, close: 106 },
  { open: 109, high: 152, low: 98, close: 142 },
  { open: 141, high: 181, low: 130, close: 171 },
  { open: 171, high: 181, low: 148, close: 159 },
  { open: 160, high: 170, low: 134, close: 145 },
  { open: 145, high: 167, low: 134, close: 157 },
  { open: 157, high: 167, low: 142, close: 153 },
]
