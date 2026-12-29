import { useCallback, useEffect, useState } from 'react'
import type { DisplayPreferences } from './model'

export function useWorkspaceData<T>(load: (signal: AbortSignal) => Promise<T>, revision: number) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ load: typeof load; status: 'success'; data: T } | { load: typeof load; status: 'error' }>()
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(data => { if (!controller.signal.aborted) setResult({ load, status: 'success', data }) },
      () => { if (!controller.signal.aborted) setResult({ load, status: 'error' }) })
    return () => controller.abort()
  }, [load, revision, version])
  const state = result?.load === load ? result : { status: 'loading' as const }
  return { state, retry: () => setVersion(v => v + 1) }
}
export function useWorkspaceAction() {
  const [busy, setBusy] = useState(false), [feedback, setFeedback] = useState('')
  const run = useCallback(async (work: () => Promise<void>, success: string) => {
    setBusy(true); setFeedback('')
    try { await work(); setFeedback(success) }
    catch (e) { setFeedback(e instanceof Error ? e.message : 'Unable to complete the request. Please retry.') }
    finally { setBusy(false) }
  }, [])
  return { busy, feedback, run, setFeedback }
}
export function displayDate(at: string, prefs?: DisplayPreferences) {
  const zone = prefs?.timeZone ?? 'UTC', locale = prefs?.numberFormat ?? 'en-US'
  const date = new Date(at)
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: zone }).formatToParts(date)
  const part = (type: string) => parts.find(p => p.type === type)?.value
  const formatted = prefs?.dateFormat === 'iso'
    ? [part('year'), part('month'), part('day')].join('-')
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: zone }).format(date)
  return formatted + ' · ' + new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(date) + ' ' + zone
}
