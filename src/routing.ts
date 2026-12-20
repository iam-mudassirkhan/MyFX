import { useSyncExternalStore } from 'react'

export const forexPath = '/markets/forex'
const routeChange = 'foxnance:navigate'

function subscribe(notify: () => void) {
  window.addEventListener('popstate', notify)
  window.addEventListener(routeChange, notify)
  return () => {
    window.removeEventListener('popstate', notify)
    window.removeEventListener(routeChange, notify)
  }
}

export function usePagePath() {
  return useSyncExternalStore(subscribe, () => location.pathname.replace(/\/$/, '') || '/')
}

export function visit(url: URL) {
  history.pushState(null, '', url)
  window.dispatchEvent(new Event(routeChange))
}
