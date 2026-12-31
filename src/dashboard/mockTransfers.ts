import type { TradingAccount } from './domain'
import type { AccountEligibility } from './kycDomain'
import type { FinancialRecord, MockFinancialRepository } from './mockFinancialRepository'
import { defaultFundingPolicy } from './mockDeposits'
import { reservationFor, withdrawalFunds } from './withdrawalConfig'
import type { WithdrawalPositionState } from './withdrawalDomain'
import { assertTransferTransition, transferOptions, transferQuote, transferReservation } from './transferConfig'
import type { InternalTransfer, TransferDraft, TransferOptions, TransferStatus } from './transferDomain'

export function createMockTransfers(repository: MockFinancialRepository, authorize: (owner: string) => boolean,
  baseAccounts: (owner: string) => readonly TradingAccount[], eligibility: (owner: string) => AccountEligibility,
  positions: (account: TradingAccount) => WithdrawalPositionState, options: TransferOptions = transferOptions, immediate = true) {
  function check(owner: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!authorize(owner)) throw new Error('Transfer unavailable.')
  }
  function accounts(owner: string, record: FinancialRecord): TransferAccountList {
    const kyc = eligibility(owner)
    const holds = [...record.withdrawals.map(reservationFor), ...record.transfers.map(transferReservation)]
    return repository.applyBalances(owner, baseAccounts(owner), record).map((account) => {
      const funding = defaultFundingPolicy(account, kyc)
      const position = positions(account)
      const funds = withdrawalFunds(account, holds, position)
      const destinationAllowed = funding.state === 'eligible' && account.kind === 'live' && account.status === 'active'
      const sourceAllowed = destinationAllowed && position === 'clear' && account.usedMargin.minor === 0 && funds.available.minor > 0
      const reason = !destinationAllowed ? funding.reason : position !== 'clear' || account.usedMargin.minor !== 0
        ? 'Source transfers require a confirmed clear position snapshot and zero used margin.'
        : !funds.available.minor ? 'No transferable funds are currently available.' : 'Eligible for a simulated transfer.'
      return { account, funds: destinationAllowed ? funds : { ...funds, available: { ...funds.available, minor: 0 } },
        positions: position, sourceAllowed, destinationAllowed, reason }
    })
  }
  return {
    async list(owner: string, signal: AbortSignal) { check(owner, signal); return repository.read(owner).transfers },
    async options(signal: AbortSignal) { signal.throwIfAborted(); return options },
    async accounts(owner: string, signal: AbortSignal) { check(owner, signal); return accounts(owner, repository.read(owner)) },
    quote: transferQuote,
    async submit(owner: string, draft: TransferDraft, key: string, signal: AbortSignal) {
      check(owner, signal)
      return repository.submitTransfer(owner, draft, key, (record, at) => {
        check(owner, signal)
        const quote = transferQuote(draft, accounts(owner, record), options)
        const history: InternalTransfer['history'] = [{ status: 'pending', at }]
        if (immediate) history.push({ status: 'processing', at }, { status: 'completed', at })
        return { id: 'tr-' + key, ownerId: owner, idempotencyKey: key, sourceId: draft.sourceId,
          destinationId: draft.destinationId, quote, status: immediate ? 'completed' : 'pending', createdAt: at, history }
      })
    },
    async detail(owner: string, id: string, signal: AbortSignal) {
      check(owner, signal); return repository.read(owner).transfers.find((t) => t.id === id) ?? null
    },
    // Simulation-only processing boundary; never passed to client UI.
    async process(owner: string, id: string, status: TransferStatus, actor: { id: string; permissions: readonly string[] }) {
      if (!authorize(owner)) throw new Error('Transfer unavailable.')
      return repository.transitionTransfer(owner, id, status, actor, (record, request) => {
        const withoutHold = { ...record, transfers: record.transfers.filter((t) => t.id !== id) }
        const draft = { sourceId: request.sourceId, destinationId: request.destinationId, amount: (request.quote.requested.minor / 100).toFixed(2) }
        const quote = transferQuote(draft, accounts(owner, withoutHold), options)
        if (quote.debit.minor !== request.quote.debit.minor || quote.credit.minor !== request.quote.credit.minor) throw new Error('Transfer terms changed; reconciliation is required.')
        return quote
      })
    },
  }
}
type TransferAccountList = import('./transferDomain').TransferAccount[]
// Check the transition map at the boundary even when adapters are replaced.
export { assertTransferTransition }
