import { useSyncExternalStore } from 'react'
import { accountStoreEvent, accountStorePrefix } from './mockAccountRepository'
import { kycStoreEvent, kycStorePrefix } from './mockVerification'
import { financialStoreEvent, financialStorePrefix } from './mockFinancialRepository'
import { partnerEvent, partnerPrefix } from './partner/mock'
import { workspaceEvent, workspacePrefix } from './clientWorkspace/store'
const promotionEvent = 'foxnance:promotions-changed'
const promotionPrefix = 'foxnance.demo-promotions.v1.'

let revision = 0
function subscribe(notify: () => void) {
  function changed(event: Event) {
    if (event instanceof StorageEvent && event.key !== null && !event.key.startsWith(partnerPrefix) && !event.key.startsWith(accountStorePrefix) && !event.key.startsWith(kycStorePrefix) && !event.key.startsWith(financialStorePrefix) && !event.key.startsWith(promotionPrefix) && !event.key.startsWith(workspacePrefix)) return
    revision += 1
    notify()
  }
  window.addEventListener(promotionEvent, changed)
  window.addEventListener(workspaceEvent, changed)
  window.addEventListener(partnerEvent, changed)
  window.addEventListener(accountStoreEvent, changed)
  window.addEventListener(kycStoreEvent, changed)
  window.addEventListener(financialStoreEvent, changed)
  window.addEventListener('storage', changed)
  return () => {
    window.removeEventListener(promotionEvent, changed)
    window.removeEventListener(workspaceEvent, changed)
    window.removeEventListener(partnerEvent, changed)
    window.removeEventListener(accountStoreEvent, changed)
    window.removeEventListener(kycStoreEvent, changed)
    window.removeEventListener(financialStoreEvent, changed)
    window.removeEventListener('storage', changed)
  }
}
export function useAccountRevision() {
  return useSyncExternalStore(subscribe, () => revision)
}

let verificationRevision = 0
function subscribeVerification(notify: () => void) {
  function changed(event: Event) {
    if (event instanceof StorageEvent && event.key !== null && !event.key.startsWith(kycStorePrefix)) return
    verificationRevision += 1
    notify()
  }
  window.addEventListener(kycStoreEvent, changed)
  window.addEventListener('storage', changed)
  return () => {
    window.removeEventListener(kycStoreEvent, changed)
    window.removeEventListener('storage', changed)
  }
}
export function useVerificationRevision() {
  return useSyncExternalStore(subscribeVerification, () => verificationRevision)
}
