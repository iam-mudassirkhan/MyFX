import type { TradingAccount } from './domain'
import type { VerificationService } from './kycDomain'
import type { DepositEligibility, DepositOptions, DepositService } from './financialDomain'
import { depositOptions, depositQuote } from './depositConfig'
import { MockFinancialRepository, mockFinancialRepository } from './mockFinancialRepository'

export type FundingEligibilityPolicy = (account: TradingAccount, kyc: Awaited<ReturnType<VerificationService['eligibility']>>) => DepositEligibility
// Provisional frontend policy. Production eligibility must be decided on the server.
export const defaultFundingPolicy: FundingEligibilityPolicy = (account, kyc) => {
  if (account.kind === 'demo') return { account, state: 'demo', reason: 'Demo accounts use virtual funds only.' }
  if (account.status === 'restricted' || account.status === 'inactive' || kyc.state === 'restricted')
    return { account, state: 'restricted', reason: 'Funding is unavailable for this account.' }
  if (account.status === 'pending') return { account, state: 'provisioning', reason: 'Account provisioning is pending.' }
  if (kyc.state === 'verification_pending') return { account, state: 'verification_pending', reason: 'Verification is pending.' }
  if (kyc.state !== 'eligible') return { account, state: 'verification_required', reason: 'Complete identity verification first.' }
  return { account, state: 'eligible', reason: 'Eligible for a simulated deposit request.' }
}

export function createMockDeposits(repository: MockFinancialRepository, authorize: (id: string) => boolean,
  list: (id: string, signal: AbortSignal) => Promise<readonly TradingAccount[]>,
  verification: Pick<VerificationService, 'eligibility'>, options: DepositOptions = depositOptions,
  policy: FundingEligibilityPolicy = defaultFundingPolicy): DepositService {
  function check(id: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!authorize(id)) throw new Error('Deposit unavailable.')
  }
  async function eligibility(id: string, signal: AbortSignal): Promise<DepositEligibility[]> {
    check(id, signal)
    const [accounts, kyc] = await Promise.all([list(id, signal), verification.eligibility(id, signal)])
    return accounts.map((account) => policy(account, kyc))
  }
  return {
    async list(id, signal) { check(id, signal); return repository.read(id).deposits },
    async options(signal) { signal.throwIfAborted(); return options },
    accounts: eligibility,
    quote: depositQuote,
    async submit(id, draft, key, signal) {
      const accounts = await eligibility(id, signal)
      const selected = accounts.find((item) => item.account.id === draft.accountId)
      if (!selected || selected.state !== 'eligible' || !options.methods.some((m) =>
        m.id === draft.methodId && m.available && m.currencies.includes(selected.account.balance.currency))) throw new Error('Account or method unavailable.')
      depositQuote(draft, options)
      signal.throwIfAborted()
      return repository.submit(id, draft, key)
    },
    async detail(id, reference, signal) { check(id, signal); return repository.read(id).deposits.find((d) => d.id === reference) ?? null },
    async forAccount(id, accountId, signal) {
      check(id, signal)
      const accounts = await list(id, signal)
      return accounts.some((a) => a.id === accountId) ? repository.read(id).deposits.filter((d) => d.accountId === accountId) : []
    },
  }
}
export { mockFinancialRepository }
