import { accounts } from '../data/tradingAccounts'
import { featuredAccountBadge } from './accountFeature'
import type { CreationDraft, CreationEligibility, CreationErrors, CreationOptions } from './creationDomain'

// Provisional values for the local demonstration. Client approval is required for production.
export const creationOptions: CreationOptions = {
  types: accounts.map((type) => ({
    id: type.id, title: type.title, minimumLiveDeposit: { minor: type.minimum * 100, currency: type.currency },
    maxLeverage: type.maxLeverage, currency: type.currency, artwork: type.cardArtwork,
    featured: type.isFeatured, badgeLabel: featuredAccountBadge(type.title),
  })),
  platforms: [{ id: 'MT5', available: true }, { id: 'WebTrader', available: false }],
  demoBalances: [100000, 1000000, 5000000].map((minor) => ({ minor, currency: 'USD' })),
  demoLeverages: ['1:100', '1:200', '1:500'],
}

export function validateCreation(draft: CreationDraft, eligibility: CreationEligibility, options: CreationOptions): CreationErrors {
  const errors: CreationErrors = {}
  const type = options.types.find((item) => item.id === draft.typeId)
  if (draft.kind !== 'live' && draft.kind !== 'demo') errors.kind = 'Choose an account category.'
  if (!type) errors.typeId = 'Choose an available account type.'
  if (!options.platforms.some((item) => item.id === draft.platform && item.available)) errors.platform = 'Choose an available platform.'
  if (!type || draft.currency !== type.currency) errors.currency = 'Choose the supported base currency.'
  const allowedLeverages = draft.kind === 'demo' ? options.demoLeverages : type ? [type.maxLeverage] : []
  const ceiling = Number(type?.maxLeverage.split(':')[1] ?? 0)
  const leverage = Number(draft.leverage.split(':')[1])
  if (!allowedLeverages.includes(draft.leverage) || !Number.isSafeInteger(leverage) || leverage > ceiling) errors.leverage = 'Choose a supported leverage preference.'
  if (draft.kind === 'demo' && !options.demoBalances.some((value) => value.minor === draft.virtualBalanceMinor)) errors.virtualBalanceMinor = 'Choose an available virtual balance.'
  if (draft.kind === 'live' && draft.virtualBalanceMinor !== null) errors.virtualBalanceMinor = 'Live requests cannot include virtual funds.'
  if (draft.kind === 'live' && eligibility === 'restricted') errors.eligibility = 'Live account requests are unavailable for this profile.'
  return errors
}
