import { compareAccountsPath } from '../routing'

export interface TradingSpecification {
  name: string
  status: string
}

export const tradingConditions = {
  name: 'Clarity in every',
  heading: 'trade.',
  breadcrumb: 'Trading conditions',
  description: 'Initial specifications and trading terms.',
  actionLabel: 'Compare accounts',
  accountLink: compareAccountsPath,
  artwork: '/foxnance/trading-conditions-hero.webp',
  artworkWidth: 960,
  artworkHeight: 640,
  alt: 'Metallic trading specifications clipboard with an engraved chart and silver pen',
  title: 'Trading Conditions | Foxnance',
  meta: 'Explore Foxnance trading specifications and initial trading terms. Final contract specifications, pricing, and conditions are pending confirmation.',
}

export const tradingSpecifications: readonly TradingSpecification[] = [
  'Spreads',
  'Commissions',
  'Swap charges',
  'Execution',
  'Trading hours',
  'Margin call and stop out',
  'Contract sizes',
].map((name) => ({ name, status: 'To be finalized' }))

export const riskAwareness = {
  title: 'Risk awareness',
  description: 'Leverage magnifies both potential losses and gains. Terms are subject to final confirmation.',
}
