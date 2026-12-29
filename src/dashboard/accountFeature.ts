import { accounts } from '../data/tradingAccounts'

export function featuredAccountBadge(name: string) {
  const type = accounts.find((account) => account.title === name)
  if (type?.title === 'Fox Prime' && type.isFeatured) return 'Most Selling'
  return type?.isFeatured ? type.badgeLabel : undefined
}
