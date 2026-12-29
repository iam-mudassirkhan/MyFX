import { accounts } from '../data/tradingAccounts'

export function featuredAccountBadge(name: string) {
  const type = accounts.find((account) => account.title === name)
  return type?.isFeatured ? type.badgeLabel : undefined
}
