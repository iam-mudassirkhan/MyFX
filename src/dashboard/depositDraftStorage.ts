import type { DepositDraft, PaymentMethodId } from './financialDomain'

const prefix = 'foxnance.demo-deposit-draft.v1.'
export interface SavedDeposit { draft: DepositDraft; key: string }
export function readDepositDraft(owner: string): SavedDeposit | null {
  try {
    const raw = sessionStorage.getItem(prefix + encodeURIComponent(owner))
    if (!raw) return null
    const item = JSON.parse(raw) as SavedDeposit
    if (!/^[a-f0-9-]{36}$/i.test(item.key) || typeof item.draft?.accountId !== 'string' ||
      !['bank', 'card', 'wallet', 'digital'].includes(item.draft.methodId) || !/^\d{1,16}(?:\.\d{1,2})?$/.test(item.draft.amount)) return null
    return item
  } catch { return null }
}
export function saveDepositDraft(owner: string, value: SavedDeposit | null) {
  try {
    const key = prefix + encodeURIComponent(owner)
    if (value) sessionStorage.setItem(key, JSON.stringify(value))
    else sessionStorage.removeItem(key)
  } catch { /* The current form still retains its in-memory idempotency key. */ }
}
export function initialDepositDraft(accountId: string): DepositDraft {
  return { accountId, methodId: 'bank' as PaymentMethodId, amount: '' }
}
