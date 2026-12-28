import type { WithdrawalDraft } from './withdrawalDomain'

interface SavedWithdrawal { draft: WithdrawalDraft; key: string }
const storageKey = (owner: string) => 'foxnance.demo-withdrawal-draft.v1.' + encodeURIComponent(owner)

export function readWithdrawalDraft(owner: string): SavedWithdrawal | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey(owner)) ?? 'null') as SavedWithdrawal | null
    if (!value || !/^[a-f0-9-]{36}$/i.test(value.key) || typeof value.draft?.accountId !== 'string' ||
      !['bank', 'wallet', 'digital'].includes(value.draft.methodId) || typeof value.draft.destinationId !== 'string' ||
      !/^\d{1,16}(?:\.\d{1,2})?$/.test(value.draft.amount)) return null
    return value
  } catch { return null }
}

export function saveWithdrawalDraft(owner: string, value: SavedWithdrawal) {
  try { sessionStorage.setItem(storageKey(owner), JSON.stringify(value)) }
  catch { /* The current form retains the request reference in memory. */ }
}
