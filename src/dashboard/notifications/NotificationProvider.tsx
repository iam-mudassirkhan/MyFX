import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { NotificationService } from './model'
import { Context, type ContextValue, type State } from './context'
import { notificationEvent, notificationPrefix } from './service'

export function NotificationProvider({ service, owner, revision, children }: {
  service: NotificationService; owner: string; revision: number; children: ReactNode
}) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<State>({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const retry = useCallback(() => setVersion(v => v + 1), [])
  useEffect(() => {
    function storage(event: StorageEvent) {
      if (event.key === null || event.key === notificationPrefix + encodeURIComponent(owner)) retry()
    }
    window.addEventListener(notificationEvent, retry)
    window.addEventListener('storage', storage)
    return () => { window.removeEventListener(notificationEvent, retry); window.removeEventListener('storage', storage) }
  }, [owner, retry])
  useEffect(() => {
    const controller = new AbortController()
    service.summary(owner, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ status: 'success', data })
    }, () => { if (!controller.signal.aborted) setState({ status: 'error' }) })
    return () => controller.abort()
  }, [service, owner, revision, version])
  const action = useCallback(async (id?: string, read = true) => {
    setBusy(true); setFeedback('')
    try {
      const signal = new AbortController().signal
      if (id) await service.setRead(owner, id, read, signal)
      else await service.markAllRead(owner, signal)
      retry()
      setFeedback(id ? (read ? 'Marked as read.' : 'Marked as unread.') : 'All notifications marked as read.')
    } catch { setFeedback('Unable to update notifications. Please retry.'); retry() }
    finally { setBusy(false) }
  }, [owner, service, retry])
  const value = useMemo<ContextValue>(() => ({ service, owner, version: version + revision, state, busy, feedback,
    setRead: (id, read) => action(id, read), markAll: () => action(), retry }),
  [service, owner, version, revision, state, busy, feedback, action, retry])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
