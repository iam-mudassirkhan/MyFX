export interface TradingAccount {
  id: string
  title: string
  minimum: number
  currency: 'USD'
  maxLeverage: string
  spreadCharges: string | null
  swapCharges: string | null
  artwork: string
  cardArtwork: string
  accent: boolean
  isFeatured: boolean
  badgeLabel?: string
}

export const accounts: readonly TradingAccount[] = [
  {
    id: 'fox-start',
    title: 'Fox Start',
    minimum: 10,
    currency: 'USD',
    maxLeverage: '1:500',
    spreadCharges: null,
    swapCharges: null,
    artwork: '/foxnance/start.webp',
    cardArtwork: '/foxnance/home-icons/fox-start.webp',
    accent: false,
    isFeatured: false,
  },
  {
    id: 'fox-edge',
    title: 'Fox Edge',
    minimum: 100,
    currency: 'USD',
    maxLeverage: '1:500',
    spreadCharges: null,
    swapCharges: null,
    artwork: '/foxnance/edge.webp',
    cardArtwork: '/foxnance/home-icons/fox-edge.webp',
    accent: true,
    isFeatured: false,
  },
  {
    id: 'fox-prime',
    title: 'Fox Prime',
    minimum: 500,
    currency: 'USD',
    maxLeverage: '1:500',
    spreadCharges: null,
    swapCharges: null,
    artwork: '/foxnance/prime.webp',
    cardArtwork: '/foxnance/home-icons/fox-prime.webp',
    accent: true,
    isFeatured: true,
    badgeLabel: 'Most Selling',
  },
  {
    id: 'fox-raw',
    title: 'Fox Raw',
    minimum: 2000,
    currency: 'USD',
    maxLeverage: '1:500',
    spreadCharges: null,
    swapCharges: null,
    artwork: '/foxnance/raw.webp',
    cardArtwork: '/foxnance/home-icons/fox-raw.webp',
    accent: false,
    isFeatured: false,
  },
]

export const deposit = (account: TradingAccount) => '$' + account.minimum.toLocaleString('en-US')
export const leverage = (account: TradingAccount) => 'Up to ' + account.maxLeverage
export const charge = (value: string | null) => value ?? 'Pending confirmation'
export const eligibility =
  'Maximum leverage is subject to regulatory requirements and customer eligibility.'
