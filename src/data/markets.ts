import type { Instrument, MarketCategory } from '../types/markets'
import forex from '../assets/forex.webp'
import commodities from '../assets/commodities.webp'
import metals from '../assets/metals.webp'
import indices from '../assets/indices.webp'
import shares from '../assets/shares.webp'
import crypto from '../assets/crypto.webp'

// Fixed demonstration snapshot. Keep the source of quotes independent of presentation.
export const markets: MarketCategory[] = [
  {
    id: 'forex',
    name: 'Forex',
    shortName: 'Forex',
    image: forex,
    description:
      'Compare major currency pairs and see how the euro, pound and yen move against the US dollar.',
    instruments: [
      {
        symbol: 'EUR/USD',
        name: 'Euro / US Dollar',
        price: 1.08642,
        decimals: 5,
        change: 0.21,
        icon: 'eu',
      },
      {
        symbol: 'GBP/USD',
        name: 'British Pound / US Dollar',
        price: 1.27385,
        decimals: 5,
        change: -0.14,
        icon: 'gb',
      },
      {
        symbol: 'USD/JPY',
        name: 'US Dollar / Japanese Yen',
        price: 154.328,
        decimals: 3,
        change: 0.38,
        icon: 'jp',
      },
    ],
  },
  {
    id: 'commodities',
    name: 'Commodities',
    shortName: 'Commodities',
    image: commodities,
    description:
      'Follow global energy benchmarks, from the two major crude oil grades to natural gas.',
    instruments: [
      { symbol: 'USOIL', name: 'WTI Crude Oil', price: 78.21, decimals: 2, change: 0.41 },
      { symbol: 'UKOIL', name: 'Brent Crude Oil', price: 82.67, decimals: 2, change: 0.36 },
      { symbol: 'NGAS', name: 'Natural Gas', price: 2.582, decimals: 3, change: -0.54 },
    ],
  },
  {
    id: 'metals',
    name: 'Precious Metals',
    shortName: 'Metals',
    image: metals,
    description:
      'Explore gold, silver and platinum priced against the US dollar, and compare their daily movements.',
    instruments: [
      {
        symbol: 'XAU/USD',
        name: 'Gold / US Dollar',
        price: 2348.65,
        decimals: 2,
        change: 0.62,
        icon: 'gold',
      },
      { symbol: 'XAG/USD', name: 'Silver / US Dollar', price: 29.45, decimals: 2, change: -0.32 },
      { symbol: 'XPT/USD', name: 'Platinum / US Dollar', price: 995.3, decimals: 2, change: 0.85 },
    ],
  },
  {
    id: 'indices',
    name: 'Indices',
    shortName: 'Indices',
    image: indices,
    description: 'Track groups of leading companies through major US stock market benchmarks.',
    instruments: [
      {
        symbol: 'US30',
        name: 'US Industrial 30',
        price: 38921.6,
        decimals: 2,
        change: -0.26,
        icon: 'us',
      },
      {
        symbol: 'NAS100',
        name: 'US Tech 100',
        price: 17983.4,
        decimals: 2,
        change: 0.92,
        icon: 'nas',
      },
      { symbol: 'US500', name: 'US Large Cap 500', price: 5267.84, decimals: 2, change: 0.16 },
    ],
  },
  {
    id: 'shares',
    name: 'Shares CFDs',
    shortName: 'Shares',
    image: shares,
    description:
      'Compare contracts for difference linked to individual companies in technology and retail.',
    instruments: [
      { symbol: 'AAPL', name: 'Apple', price: 192.26, decimals: 2, change: 0.38 },
      { symbol: 'MSFT', name: 'Microsoft', price: 425.34, decimals: 2, change: -0.52 },
      { symbol: 'AMZN', name: 'Amazon', price: 184.3, decimals: 2, change: 0.81 },
    ],
  },
  {
    id: 'crypto',
    name: 'Crypto CFDs',
    shortName: 'Crypto',
    image: crypto,
    description:
      'Follow the price movements of digital assets through contracts for difference on major crypto pairs.',
    instruments: [
      {
        symbol: 'BTC/USD',
        name: 'Bitcoin / US Dollar',
        price: 68432.5,
        decimals: 2,
        change: 1.87,
        icon: 'btc',
      },
      { symbol: 'ETH/USD', name: 'Ether / US Dollar', price: 3569.71, decimals: 2, change: 0.76 },
      { symbol: 'SOL/USD', name: 'Solana / US Dollar', price: 158.27, decimals: 2, change: -1.28 },
    ],
  },
]

export const instruments = markets.flatMap((m) => m.instruments)
export const ticker = ['XAU/USD', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'BTC/USD', 'US30', 'NAS100'].map(
  (symbol) => instruments.find((i) => i.symbol === symbol)!,
)
export function priceOf({ price, decimals }: Instrument) {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}
