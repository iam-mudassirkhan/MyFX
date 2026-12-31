import type { TradingAccount } from './domain'
import type { AccountEligibility } from './kycDomain'
import { defaultFundingPolicy } from './mockDeposits'
import type { FinancialRecord, MockFinancialRepository } from './mockFinancialRepository'
import { transferReservation } from './transferConfig'
import { reservationFor, withdrawalFunds, withdrawalOptions, withdrawalQuote } from './withdrawalConfig'
import type { WithdrawalEligibility, WithdrawalOptions, WithdrawalPayoutService, WithdrawalPositionState, WithdrawalReviewService, WithdrawalService } from './withdrawalDomain'

export function createMockWithdrawals(repository: MockFinancialRepository, authorize: (owner: string) => boolean,
  baseAccounts: (owner: string) => readonly TradingAccount[], eligibility: (owner: string) => AccountEligibility,
  positionState: (account: TradingAccount) => WithdrawalPositionState,
  options: WithdrawalOptions = withdrawalOptions): WithdrawalService {
  function check(owner: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!authorize(owner)) throw new Error('Withdrawal unavailable.')
  }
  function eligibleAccounts(owner: string, record: FinancialRecord): WithdrawalEligibility[] {
    const kyc = eligibility(owner)
    const reservations = [...record.withdrawals.map(reservationFor), ...record.transfers.map(transferReservation)]
    return repository.applyBalances(owner, baseAccounts(owner), record).map((account) => {
      const funding = defaultFundingPolicy(account, kyc)
      const positions = positionState(account)
      const funds = withdrawalFunds(account, reservations, positions)
      if (funding.state !== 'eligible') return { ...funding, funds: { ...funds, available: { ...funds.available, minor: 0 } } }
      if (account.usedMargin.minor !== 0 || positions === 'open')
        return { account, funds, state: 'margin_restricted', reason: 'Withdrawals are unavailable with open positions or margin in use in this simulation.' }
      if (positions === 'unknown')
        return { account, funds, state: 'margin_restricted', reason: 'Open position information is unavailable for this account.' }
      if (funds.available.minor < Math.min(options.minimum, ...options.methods.filter((method) => method.available).map((method) => method.minimum ?? options.minimum)))
        return { account, funds, state: 'insufficient_funds', reason: 'This account has insufficient withdrawable funds.' }
      return { account, funds, state: 'eligible', reason: 'Eligible for a simulated withdrawal.' }
    })
  }
  return {
    async list(owner, signal) { check(owner, signal); return repository.read(owner).withdrawals },
    async options(signal) { signal.throwIfAborted(); return options },
    async accounts(owner, signal) { check(owner, signal); return eligibleAccounts(owner, repository.read(owner)) },
    quote: withdrawalQuote,
    async submit(owner, draft, key, signal) {
      check(owner, signal)
      return repository.submitWithdrawal(owner, draft, key, (record, at) => {
        check(owner, signal)
        const selected = eligibleAccounts(owner, record).find((item) => item.account.id === draft.accountId)
        if (!selected) throw new Error('Trading account unavailable.')
        const amounts = withdrawalQuote(draft, selected, options)
        if (!amounts.debit || !amounts.payout) throw new Error('Withdrawal fees are not configured for this method.')
        const method = options.methods.find((item) => item.id === draft.methodId)!
        const destination = options.destinations.find((item) => item.id === draft.destinationId)!
        return { id: 'wd-' + key, ownerId: owner, idempotencyKey: key, accountId: draft.accountId, methodId: method.id,
          methodLabel: method.label, destination, amounts: { ...amounts, debit: amounts.debit, payout: amounts.payout },
          status: 'pending_review', createdAt: at, history: [{ status: 'pending_review', actorId: owner, at }] }
      })
    },
    async detail(owner, id, signal) {
      check(owner, signal)
      return repository.read(owner).withdrawals.find((item) => item.id === id) ?? null
    },
    async cancel(owner, id, signal) { check(owner, signal); return repository.cancelWithdrawal(owner, id, signal) },
    async forAccount(owner, id, signal) {
      check(owner, signal)
      if (!baseAccounts(owner).some((account) => account.id === id)) return []
      return repository.read(owner).withdrawals.filter((item) => item.accountId === id)
    },
  }
}

// Isolated scenario adapter. The client portal only receives WithdrawalService.
export function createMockWithdrawalOperations(repository: MockFinancialRepository): {
  review: WithdrawalReviewService; payouts: WithdrawalPayoutService
} {
  return {
    review: {
      async queue(reviewer, owner) { return repository.withdrawalReviewQueue(reviewer, owner) },
      async decide(reviewer, owner, id, decision) { return repository.reviewWithdrawal(reviewer, owner, id, decision) },
    },
    payouts: {
      async record(executor, owner, id, outcome) { return repository.recordPayout(executor, owner, id, outcome) },
    },
  }
}
