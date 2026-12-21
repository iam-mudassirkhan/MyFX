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
  artwork: '/foxnance/indices-hero.webp',
  alt: 'Seven ascending red and silver metallic bars reflected on a dark surface',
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
