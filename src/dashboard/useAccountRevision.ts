import { useSyncExternalStore } from 'react'
import { accountStoreEvent, accountStorePrefix } from './mockAccountRepository'

let revision = 0
function subscribe(notify: () => void) {
  function changed(event: Event) {
    if (event instanceof StorageEvent && event.key !== null && !event.key.startsWith(accountStorePrefix)) return
    revision += 1
    notify()
  }
  window.addEventListener(accountStoreEvent, changed)
  window.addEventListener('storage', changed)
  return () => {
    window.removeEventListener(accountStoreEvent, changed)
    window.removeEventListener('storage', changed)
  }
}
export function useAccountRevision() {
  return useSyncExternalStore(subscribe, () => revision)
}
