import { forexPath, preciousMetalsPath, indicesPath, commoditiesPath, sharesCfdsPath, cryptoCfdsPath } from '../routing'
import type { MarketId } from '../types/markets'

export interface Preview {
  title: string
  body: string
  items?: readonly string[]
  compare?: boolean
  next?: string
  path?: string
}
export type OpenPreview = (info: Preview) => void
export interface Feature extends Preview {
  art: string
  description: string
  accent?: boolean
}
export interface Account {
  title: string
  art: string
  minimum: number
  accent?: boolean
}

export const heroHeadlines = [
  { title: 'Global markets.', accent: 'Infinite possibilities.' },
  { title: 'One platform.', accent: 'Six asset classes.' },
  { title: 'Explore markets.', accent: 'Find your focus.' },
  { title: 'Market insights.', accent: 'A wider view.' },
  { title: 'Trading tools.', accent: 'Make your next move.' },
] as const

export const accounts: Account[] = [
  { title: 'Fox Start', art: 'start', minimum: 10 },
  { title: 'Fox Edge', art: 'edge', minimum: 100, accent: true },
  { title: 'Fox Prime', art: 'prime', minimum: 500, accent: true },
  { title: 'Fox Raw', art: 'raw', minimum: 2000 },
]
export const deposit = (account: Account) => '$' + account.minimum.toLocaleString('en-US')
export const eligibility =
  'Maximum leverage is subject to regulatory requirements and customer eligibility.'
export const comparison: Preview = { title: 'Compare accounts', body: eligibility, compare: true }
export const login: Preview = {
  title: 'Login',
  body: 'Client login is not connected in this preview. You can explore the markets without signing in.',
  next: 'markets',
}
export const register: Preview = {
  title: 'Open Account',
  body:
    'Account opening is not available in this preview. Compare the minimum deposits before choosing an account. ' +
    eligibility,
  compare: true,
}

export const quotes = [
  { symbol: 'EUR/USD', price: '1.0842', change: '+0.21%' },
  { symbol: 'XAU/USD', price: '2,650.40', change: '+0.34%' },
  { symbol: 'GBP/USD', price: '1.2681', change: '−0.10%' },
  { symbol: 'US 500', price: '5,812.30', change: '+0.12%' },
  { symbol: 'BTC/USD', price: '96,420.00', change: '+0.42%' },
  { symbol: 'WTI', price: '70.82', change: '−0.16%' },
]

const markets: (Omit<Feature, 'body'> & { art: MarketId })[] = [
  {
    title: 'Forex',
    description: 'Major & minor currency pairs',
    art: 'forex',
    path: forexPath,
    accent: true,
    items: ['EUR/USD', 'GBP/USD', 'USD/JPY'],
  },
  {
    title: 'Precious Metals',
    description: 'Gold & silver CFDs',
    art: 'metals',
    path: preciousMetalsPath,
    items: ['XAU/USD', 'XAG/USD'],
  },
  {
    title: 'Indices',
    description: 'Leading global indices',
    art: 'indices',
    path: indicesPath,
    items: ['US 500', 'NAS 100', 'GER 40'],
  },
  {
    title: 'Commodities',
    description: 'Energy & commodities',
    art: 'commodities',
    path: commoditiesPath,
    accent: true,
    items: ['WTI', 'Brent', 'Natural Gas'],
  },
  {
    title: 'Shares CFDs',
    description: 'Global company shares',
    art: 'shares',
    path: sharesCfdsPath,
    items: ['Apple', 'Microsoft', 'Tesla'],
  },
  {
    title: 'Crypto CFDs',
    description: 'Digital asset markets',
    art: 'crypto',
    path: cryptoCfdsPath,
    items: ['BTC/USD', 'ETH/USD'],
  },
]

export const categories: Feature[] = markets.map((entry) => ({
  ...entry,
  body: 'Example instruments only. Availability and trading conditions are pending confirmation.',
  next: 'accounts',
}))

export const platforms = [
  {
    title: 'MetaTrader 5',
    art: 'mt5-desktop',
    description: 'Desktop trading, charting and analysis.',
    cta: 'Explore MT5',
    alt: 'MetaTrader 5 chart on a desktop monitor',
    body: 'This preview shows the desktop charting interface. Downloads and trading access are not connected.',
    next: 'accounts',
  },
  {
    title: 'Foxnance WebTrader',
    art: 'webtrader-devices',
    description: 'Browser-based trading, desktop and mobile.',
    cta: 'Explore WebTrader',
    alt: 'Foxnance WebTrader on desktop and mobile',
    body: 'Preview the browser-based interface for desktop and mobile. Trading access is not connected.',
    accent: true,
    next: 'accounts',
  },
] satisfies (Feature & { cta: string; alt: string })[]

export const tools: Feature[] = [
  {
    title: 'Trading calculators',
    art: 'calculator',
    description: 'Margin, pip value and profit / loss.',
    body: 'The planned calculators cover margin, pip value and profit or loss. Calculations will depend on confirmed contract specifications.',
  },
  {
    title: 'Economic calendar',
    art: 'indices',
    description: 'Follow important market events.',
    body: 'The calendar will show dates, currencies and market events. No live event feed is connected.',
  },
  {
    title: 'Market insights',
    art: 'insights',
    description: 'Explore market news and analysis.',
    body: 'Market news and analysis will be available after a data provider is connected.',
  },
]
export const partnership = {
  title: 'IB & Partnerships',
  art: 'partnership',
  lines: ['Grow together.', 'Beyond boundaries.'],
  description:
    'Explore introducing broker opportunities, affiliate programs and partnership support.',
  cta: 'Explore IB & Partnerships',
  body: 'Introducing broker and affiliate applications are not open in this preview. Partnership terms are pending confirmation.',
}
export const academy = {
  title: 'Foxnance Academy',
  art: 'academy',
  lines: ['Learn. Trade.', 'Grow.'],
  description: 'Build your understanding of markets, technical analysis and trading fundamentals.',
  cta: 'Explore Academy',
  body: 'Preview the planned learning topics. Lessons and guides are being prepared.',
  items: [
    'Trading basics',
    'Technical analysis',
    'Risk management',
    'Market terminology',
    'Fundamental analysis',
    'Market psychology',
  ],
}
export const about = {
  title: 'About us',
  body: 'Foxnance brings markets, trading platforms and education together. Company and regulatory information is pending confirmation.',
  next: 'platforms',
}
export const conditions = {
  title: 'Trading conditions',
  body: 'Spreads, commissions, trading hours and contract specifications are pending confirmation.',
  next: 'accounts',
}
export const company: Preview[] = [
  about,
  {
    title: 'Contact',
    body: 'Official contact details and the enquiry form are pending confirmation.',
  },
  {
    title: 'Help center',
    body: 'Account and platform support is not connected in this preview. Explore the account options on this page.',
    next: 'accounts',
  },
  {
    title: 'Legal documents',
    body: 'Client-approved policies, agreements and risk disclosures are pending. No final documents are available in this preview.',
  },
]
