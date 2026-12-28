import { FinancialSummary } from './FinancialSummary'
import { money } from './format'
import type { Money } from './domain'
import type { PayoutDestination, WithdrawalAmounts, WithdrawalEligibility } from './withdrawalDomain'

const quoted = (amount: Money | null | undefined, hasQuote: boolean) =>
  amount ? money(amount) : hasQuote ? 'Not configured' : '—'

export function WithdrawalSummary({ account, method, destination, amounts }: {
  account?: WithdrawalEligibility; method?: string; destination?: PayoutDestination; amounts: WithdrawalAmounts | null
}) {
  const funds = account?.funds
  const remaining = funds && amounts?.debit
    ? money({ ...funds.available, minor: funds.available.minor - amounts.debit.minor }) : '—'
  return <FinancialSummary title="Withdrawal summary" rows={[
    ['Trading account', account?.account.reference ?? '—'],
    ['Method', method ?? '—'],
    ['Sample destination', destination?.label ?? '—'],
    ['Currency', account?.account.balance.currency ?? '—'],
    ['Withdrawable funds', funds ? money(funds.available) : '—'],
    ['Already reserved', funds ? money(funds.reserved) : '—'],
    ['Requested withdrawal', quoted(amounts?.requested, !!amounts)],
    ['Provider fee', quoted(amounts?.providerFee, !!amounts)],
    ['Brokerage fee', quoted(amounts?.brokerageFee, !!amounts)],
    ['Total account debit on settlement', quoted(amounts?.debit, !!amounts)],
    ['Expected simulated payout', quoted(amounts?.payout, !!amounts)],
    ['Withdrawable after reservation', remaining],
  ]} note="Fees and limits shown here are provisional simulation values. Submitting holds the debit amount for review." />
}
