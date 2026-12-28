import { parseAmount, safeAdd } from './depositConfig'
import type { Money } from './domain'
import type { InternalTransfer, TransferAccount, TransferDraft, TransferOptions, TransferQuote, TransferStatus } from './transferDomain'

const usd = (minor: number): Money => ({ minor, currency: 'USD' })
// Provisional simulation only. These values are not brokerage pricing or limits.
export const transferOptions: TransferOptions = { minimum: 100, maximum: 1000000, feeMinor: 0, quickAmounts: [10000, 50000, 100000] }
export const transferLabels: Record<TransferStatus, string> = {
  pending: 'Pending', processing: 'Processing', completed: 'Completed', failed: 'Failed',
  rejected: 'Rejected', cancelled: 'Cancelled', reconciliation_required: 'Reconciliation Required',
}
const transitions: Record<TransferStatus, readonly TransferStatus[]> = {
  pending: ['processing', 'rejected', 'cancelled'],
  processing: ['completed', 'failed', 'reconciliation_required'],
  reconciliation_required: ['completed', 'failed'],
  completed: [], failed: [], rejected: [], cancelled: [],
}
export function assertTransferTransition(from: TransferStatus, to: TransferStatus) {
  if (!transitions[from]?.includes(to)) throw new Error('Invalid transfer status transition.')
}
export function transferReservation(request: InternalTransfer) {
  const state = request.status === 'completed' ? 'consumed'
    : ['failed', 'rejected', 'cancelled'].includes(request.status) ? 'released' : 'held'
  return { transactionId: request.id, accountId: request.sourceId, amount: request.quote.debit, state } as const
}
export function transferQuote(draft: TransferDraft, accounts: readonly TransferAccount[], options: TransferOptions): TransferQuote {
  const source = accounts.find((a) => a.account.id === draft.sourceId)
  const destination = accounts.find((a) => a.account.id === draft.destinationId)
  if (!source || !destination) throw new Error('Choose two accounts belonging to your profile.')
  if (source.account.id === destination.account.id) throw new Error('Choose two different accounts.')
  if (!source.sourceAllowed) throw new Error(source.reason)
  if (!destination.destinationAllowed) throw new Error(destination.reason)
  if (source.account.balance.currency !== 'USD' || destination.account.balance.currency !== 'USD' || source.account.balance.currency !== destination.account.balance.currency) throw new Error('Account currencies must match.')
  const amount = parseAmount(draft.amount)
  if (amount < options.minimum || amount > options.maximum) throw new Error('Amount is outside the configured demo limits.')
  if (options.feeMinor === null) throw new Error('Transfer fees have not been configured.')
  const debit = safeAdd(amount, options.feeMinor)
  if (debit > source.funds.available.minor) throw new Error('Insufficient transferable funds.')
  return {
    requested: usd(amount), fee: usd(options.feeMinor), debit: usd(debit), credit: usd(amount),
    sourceAfter: usd(source.account.balance.minor - debit),
    destinationAfter: usd(safeAdd(destination.account.balance.minor, amount)),
    availableAfter: usd(source.funds.available.minor - debit),
  }
}
