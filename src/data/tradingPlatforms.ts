import { accountsPath } from '../routing'

export interface TradingPlatform {
  id: string
  name: string
  heading: string
  description: string
  artwork: string
  artworkAlt: string
  artworkWidth: number
  artworkHeight: number
  availability: 'pending-integration'
  accessOptions?: readonly { label: string; verifiedUrl: string }[]
}

export const metaTrader5: TradingPlatform = {
  id: 'metatrader-5',
  name: 'MetaTrader 5',
  heading: 'Trade your way.',
  description: 'Explore desktop and mobile platform access, charting and analysis.',
  artwork: '/foxnance/home-icons/mt5-desktop.webp',
  artworkAlt: 'Metallic MetaTrader 5 desktop setup with an illustrative candlestick chart',
  artworkWidth: 600,
  artworkHeight: 420,
  availability: 'pending-integration',
}

export const platformAccess = {
  title: 'Platform access',
  description: 'Final launch and download options will follow integration.',
  accountsLink: accountsPath,
}
