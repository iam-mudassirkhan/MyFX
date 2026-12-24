import { createContext, useContext } from 'react'
import type { TradingAccount } from '../data/tradingAccounts'

export type AccountChoice = Pick<TradingAccount, 'id' | 'title'>

export const AccountAccess = createContext<{
  start: (trigger: HTMLElement, account?: AccountChoice) => void
  signUp: (trigger: HTMLElement, account?: AccountChoice) => void
  logIn: (trigger: HTMLElement) => void
} | null>(null)

export function useAccountAccess() {
  const access = useContext(AccountAccess)
  if (!access) throw new Error('Account access is unavailable')
  return access
}
