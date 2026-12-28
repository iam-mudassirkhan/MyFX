import { parseAmount, safeAdd } from './depositConfig'
import type { Money, TradingAccount } from './domain'
import type { FundAvailability, FundReservation, WithdrawalDraft, WithdrawalEligibility, WithdrawalMethod, WithdrawalOptions, WithdrawalPositionState, WithdrawalRequest, WithdrawalStatus } from './withdrawalDomain'

export const withdrawalOptions: WithdrawalOptions = {
  minimum: 100, maximum: 1000000,
  methods: [
    { id: 'bank', label: 'Bank Transfer', description: 'Predefined sample bank destination.', available: true, currencies: ['USD'],
      fees: { providerMinor: 0, brokerageMinor: 0, treatment: 'on_top' } },
    { id: 'digital', label: 'Digital Asset Payout', description: 'Sample destination. Fee rules are not configured.', available: true, currencies: ['USD'] },
    { id: 'wallet', label: 'E-Wallet', description: 'Sample destination. Fee rules are not configured.', available: true, currencies: ['USD'] },
  ],
  destinations: [
    { id: 'sample-bank-1', methodId: 'bank', currency: 'USD', label: 'Sample bank account •••• 0001' },
    { id: 'sample-digital-1', methodId: 'digital', currency: 'USD', label: 'Sample digital destination' },
    { id: 'sample-wallet-1', methodId: 'wallet', currency: 'USD', label: 'Sample e-wallet' },
  ],
}
const usd = (minor: number): Money => ({ minor, currency: 'USD' })
export const withdrawalLabels: Record<WithdrawalStatus, string> = {
  pending_review: 'Pending Review', information_required: 'Additional Information Required', approved: 'Approved',
  processing: 'Processing', reconciliation_required: 'Reconciliation Required', completed: 'Completed',
  rejected: 'Rejected', failed: 'Failed', cancelled: 'Cancelled',
}
const transitions: Record<WithdrawalStatus, readonly WithdrawalStatus[]> = {
  pending_review: ['approved', 'rejected', 'cancelled', 'information_required'],
  information_required: ['pending_review', 'rejected', 'cancelled'],
  approved: ['processing'],
  processing: ['completed', 'failed', 'reconciliation_required'],
  reconciliation_required: ['completed', 'failed'],
  completed: [], failed: [], cancelled: [], rejected: [],
}
export function assertWithdrawalTransition(from: WithdrawalStatus, to: WithdrawalStatus) {
  if (!transitions[from]?.includes(to)) throw new Error('Invalid withdrawal status transition.')
}
export function canCancelWithdrawal(status: WithdrawalStatus) {
  return transitions[status].includes('cancelled')
}
export function reservationFor(request: WithdrawalRequest): FundReservation {
  const state = request.status === 'completed' ? 'consumed'
    : ['cancelled', 'failed', 'rejected'].includes(request.status) ? 'released' : 'held'
  return { transactionId: request.id, accountId: request.accountId, amount: request.amounts.debit, state }
}
export function withdrawalFunds(account: TradingAccount, reservations: readonly FundReservation[], positions: WithdrawalPositionState): FundAvailability {
  const reserved = reservations.filter((item) => item.accountId === account.id && item.state === 'held')
    .reduce((sum, item) => safeAdd(sum, item.amount.minor), 0)
  const { minor: balance } = account.balance
  const { minor: equity } = account.equity
  const { minor: used } = account.usedMargin
  const valid = [balance, equity, used].every(Number.isSafeInteger) && used >= 0 &&
    account.balance.currency === 'USD' && account.equity.currency === 'USD' && account.usedMargin.currency === 'USD'
  const freeMargin = valid ? equity - used : 0
  const available = valid && account.kind === 'live' && account.status === 'active' && used === 0 && positions === 'clear'
    ? Math.max(0, Math.min(balance, equity) - reserved) : 0
  return { reserved: usd(reserved), available: usd(available), freeMargin: usd(freeMargin), floatingProfit: usd(valid ? equity - balance : 0) }
}
export function withdrawalLimits(method: WithdrawalMethod, options: WithdrawalOptions) {
  return { minimum: method.minimum ?? options.minimum, maximum: method.maximum ?? options.maximum }
}
export function maximumWithdrawal(available: number, method: WithdrawalMethod, options: WithdrawalOptions) {
  if (!method.available || !method.fees) return 0
  const { minimum, maximum } = withdrawalLimits(method, options)
  const fees = safeAdd(method.fees.brokerageMinor, method.fees.providerMinor)
  const addOn = method.fees.treatment === 'on_top'
  const amount = Math.min(maximum, available - (addOn ? fees : 0))
  return amount >= minimum && (addOn || amount > fees) ? amount : 0
}
export function withdrawalQuote(draft: WithdrawalDraft, selected: WithdrawalEligibility, options: WithdrawalOptions) {
  if (selected.account.id !== draft.accountId || selected.state !== 'eligible') throw new Error(selected.reason)
  const method = options.methods.find((item) => item.id === draft.methodId && item.available)
  const currency = selected.account.balance.currency
  if (!method?.currencies.includes(currency)) throw new Error('Choose a method that supports the account currency.')
  if (!options.destinations.some((item) => item.id === draft.destinationId && item.methodId === method.id && item.currency === currency))
    throw new Error('Choose a supported sample payout destination.')
  const amount = parseAmount(draft.amount)
  const { minimum, maximum } = withdrawalLimits(method, options)
  if (amount < minimum || amount > maximum) throw new Error('Amount is outside the configured demo limits.')
  if (amount > selected.funds.available.minor) throw new Error('Insufficient withdrawable funds.')
  if (!method.fees) return { requested: usd(amount), providerFee: null, brokerageFee: null, debit: null, payout: null }
  const { providerMinor, brokerageMinor, treatment } = method.fees
  const fees = safeAdd(providerMinor, brokerageMinor)
  const debit = treatment === 'on_top' ? safeAdd(amount, fees) : amount
  const payout = treatment === 'from_payout' ? amount - fees : amount
  if (payout <= 0) throw new Error('Amount must exceed the configured fees.')
  if (debit > selected.funds.available.minor) throw new Error('Insufficient withdrawable funds for amount and fees.')
  return { requested: usd(amount), providerFee: usd(providerMinor), brokerageFee: usd(brokerageMinor), debit: usd(debit), payout: usd(payout) }
}
