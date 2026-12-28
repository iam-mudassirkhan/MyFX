import type { DepositAmounts, DepositDraft, DepositOptions, PaymentMethod, TransactionStatus } from './financialDomain'
import type { Money } from './domain'

// Provisional demonstration values. No provider, fee or processing time is confirmed.
export const depositOptions: DepositOptions = {
  minimum: 100, maximum: 100000000, quickAmounts: [10000, 50000, 100000],
  methods: [
    { id: 'bank', label: 'Bank transfer', available: true, currencies: ['USD'], description: 'Simulated bank transfer request.' },
    { id: 'card', label: 'Credit / debit card', available: true, currencies: ['USD'], description: 'Simulated card payment request. No card details are collected.' },
    { id: 'wallet', label: 'E-wallet', available: true, currencies: ['USD'], description: 'Simulated e-wallet request.' },
    { id: 'digital', label: 'Digital asset', available: true, currencies: ['USD'], description: 'Simulated digital asset method. No wallet address or conversion is provided.' },
  ],
}
export function parseAmount(input: string): number {
  if (!/^\d{1,16}(?:\.\d{1,2})?$/.test(input)) throw new Error('Enter a positive amount with up to two decimal places.')
  const [whole, fraction = ''] = input.split('.')
  const minor = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
  if (minor <= 0n || minor > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Enter a valid positive amount.')
  return Number(minor)
}
export function safeAdd(a: number, b: number) {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0 || !Number.isSafeInteger(a + b)) throw new Error('Amount exceeds the supported range.')
  return a + b
}
export function depositQuote(draft: DepositDraft, options: DepositOptions): DepositAmounts {
  const method: PaymentMethod | undefined = options.methods.find((m) => m.id === draft.methodId && m.available)
  if (!method || !method.currencies.includes('USD')) throw new Error('Choose an available payment method.')
  const minor = parseAmount(draft.amount)
  const min = method.minimum ?? options.minimum, max = method.maximum ?? options.maximum
  if (minor < min || minor > max) throw new Error('Amount is outside the configured demo limits.')
  const usd = (value: number): Money => ({ minor: value, currency: 'USD' })
  if (!method.fees) return { requested: usd(minor), providerFee: null, brokerageFee: null, payable: null, credited: null }
  const { providerMinor, brokerageMinor } = method.fees
  // The provisional fee model adds configured fees to the payment, and credits the requested amount.
  return { requested: usd(minor), providerFee: usd(providerMinor), brokerageFee: usd(brokerageMinor),
    payable: usd(safeAdd(safeAdd(minor, providerMinor), brokerageMinor)), credited: usd(minor) }
}
const transitions: Record<TransactionStatus, readonly TransactionStatus[]> = {
  pending: ['processing', 'completed', 'failed', 'rejected', 'cancelled', 'expired'],
  processing: ['completed', 'failed', 'rejected', 'cancelled', 'expired'],
  completed: [], failed: [], rejected: [], cancelled: [], expired: [],
}
export function assertTransactionTransition(from: TransactionStatus, to: TransactionStatus) {
  if (!transitions[from]?.includes(to)) throw new Error('Invalid transaction status transition.')
}
export const transactionLabels: Record<TransactionStatus, string> = {
  pending: 'Pending', processing: 'Processing', completed: 'Completed', failed: 'Failed',
  rejected: 'Rejected', cancelled: 'Cancelled', expired: 'Expired',
}
