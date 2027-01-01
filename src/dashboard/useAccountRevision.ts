import { useSyncExternalStore } from 'react'
import { accountStoreEvent, accountStorePrefix } from './mockAccountRepository'
import { kycStoreEvent, kycStorePrefix } from './mockVerification'
import { financialStoreEvent, financialStorePrefix } from './mockFinancialRepository'
import { partnerEvent, partnerPrefix } from './partner/mock'
import { workspaceEvent, workspacePrefix } from './clientWorkspace/store'
const promotionEvent = 'foxnance:promotions-changed'
const promotionPrefix = 'foxnance.demo-promotions.v1.'
const campaignCatalog = ['foxnance:promotion-catalog-changed','foxnance.demo-promotion-catalog.v1'] as const
const roleTemplates = ['foxnance:role-templates-changed', 'foxnance.demo-role-templates.v1'] as const
const approvals = ['foxnance:approvals-changed', 'foxnance.demo-approvals.v1'] as const
const sales = ['foxnance:sales-team-changed', 'foxnance.demo-sales-team.v1'] as const
const administrators = ['foxnance:administrator-management-changed', 'foxnance.demo-administrator-management.v1'] as const
const administration = ['foxnance:client-administration-changed', 'foxnance.demo-client-administration.v1.'] as const

function revisionStore(sources: readonly (readonly [string, string])[]) {
  let revision = 0
  const listeners = new Set<() => void>()
  const events = [...sources.map(([event]) => event), 'storage']
  function changed(event: Event) {
    const key = event instanceof StorageEvent ? event.key : null
    if (key !== null && !sources.some(([, prefix]) => key.startsWith(prefix))) return
    revision++
    listeners.forEach((notify) => notify())
  }
  function subscribe(notify: () => void) {
    if (!listeners.size) events.forEach((event) => window.addEventListener(event, changed))
    listeners.add(notify)
    return () => {
      listeners.delete(notify)
      if (!listeners.size) events.forEach((event) => window.removeEventListener(event, changed))
    }
  }
  return { subscribe, getSnapshot: () => revision }
}

const finance = [financialStoreEvent, financialStorePrefix] as const
const verification = [kycStoreEvent, kycStorePrefix] as const
const accounts = [accountStoreEvent, accountStorePrefix] as const
const generalStore = revisionStore([['foxnance:platform-notification-changed','foxnance.demo-platform-notifications.v1.'], ['foxnance:system-settings-changed','foxnance.demo-system-settings.v1'], ['foxnance:cms-changed','foxnance.demo-cms.v1'], ['foxnance:platform-reports-changed','foxnance.demo-platform-reports.v1'], ['foxnance:partner-management-changed','foxnance.demo-partner-management.v1'], ['foxnance:trading-oversight-changed', 'foxnance.demo-trading-oversight.v1'], finance, verification, accounts, administration, administrators, sales, roleTemplates, approvals, [partnerEvent, partnerPrefix],
  [promotionEvent, promotionPrefix], campaignCatalog, [workspaceEvent, workspacePrefix]])
const fundingStore = revisionStore([finance, verification, accounts])
const financeStore = revisionStore([finance])
const verificationStore = revisionStore([verification])

export function useAccountRevision() {
  return useSyncExternalStore(generalStore.subscribe, generalStore.getSnapshot)
}
export function useFundingRevision() {
  return useSyncExternalStore(fundingStore.subscribe, fundingStore.getSnapshot)
}
export function useFinancialRevision() {
  return useSyncExternalStore(financeStore.subscribe, financeStore.getSnapshot)
}
export function useVerificationRevision() {
  return useSyncExternalStore(verificationStore.subscribe, verificationStore.getSnapshot)
}
