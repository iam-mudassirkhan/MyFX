import { useSyncExternalStore } from 'react'

export const forexPath = '/markets/forex'
export const preciousMetalsPath = '/markets/precious-metals'
export const indicesPath = '/markets/indices'
export const commoditiesPath = '/markets/commodities'
export const sharesCfdsPath = '/markets/shares-cfds'
export const cryptoCfdsPath = '/markets/crypto-cfds'
export const accountsPath = '/accounts'
export const compareAccountsPath = '/accounts/compare'
export const tradingConditionsPath = '/accounts/trading-conditions'
export const metatrader5Path = '/platforms/metatrader-5'
export const webTraderPath = '/platforms/webtrader'
export const partnershipsPath = '/ib-partnerships'
export const academyPath = '/academy'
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

export function replaceLocation(url: URL) {
  history.replaceState(null, '', url)
  window.dispatchEvent(new Event(routeChange))
}
