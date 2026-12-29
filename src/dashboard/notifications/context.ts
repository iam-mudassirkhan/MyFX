import { createContext, useContext } from 'react'
import type { NotificationService, NoticeSummary } from './model'

export type State = { status: 'loading' } | { status: 'error' } | { status: 'success'; data: NoticeSummary }
export interface ContextValue {
  service: NotificationService; owner: string; version: number; state: State; busy: boolean; feedback: string
  setRead(id: string, read: boolean): Promise<void>; markAll(): Promise<void>; retry(): void
}
export const Context = createContext<ContextValue | null>(null)
export function useOptionalNotifications() { return useContext(Context) }
export function useNotificationCenter() {
  const value = useContext(Context)
  if (!value) throw new Error('Notification provider is required.')
  return value
}
