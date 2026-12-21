export type MarketId = 'forex' | 'commodities' | 'metals' | 'indices' | 'shares' | 'crypto'

export interface Instrument {
  symbol: string
  name: string
  price: number
  decimals: number
  change: number
  icon?: 'gold' | 'eu' | 'gb' | 'jp' | 'btc' | 'us' | 'nas'
}

export interface MarketCategory {
  id: MarketId
  name: string
  shortName: string
  description: string
  image: string
  instruments: Instrument[]
} 

export type DialogView =
  | { type: 'instruments'; market?: MarketId; watchlist?: boolean }
  | { type: 'login' | 'account' | 'academy' | 'about' | 'partners' | 'platform' | 'insights' }

export type OpenDialog = (view: DialogView) => void
