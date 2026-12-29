import { useEffect, useState } from 'react'

type Resource<T> = { status: 'loading' } | { status: 'error' } | { status: 'success'; data: T }

export function usePortalResource<T>(load: (signal: AbortSignal) => Promise<T>, refreshKey = 0, retainOnRefresh = false) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ load: typeof load; version: number; refreshKey: number; value: Resource<T> }>()
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ load, version, refreshKey, value: { status: 'success', data } }) },
      () => { if (!controller.signal.aborted) setResult({ load, version, refreshKey, value: { status: 'error' } }) },
    )
    return () => controller.abort()
  }, [load, version, refreshKey])
  const state: Resource<T> = result?.load === load && result.version === version &&
    (result.refreshKey === refreshKey || (retainOnRefresh && result.value.status === 'success')) ? result.value : { status: 'loading' }
  return { state, retry: () => setVersion((current) => current + 1) }
}
