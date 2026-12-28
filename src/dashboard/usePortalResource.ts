import { useEffect, useState } from 'react'

type Resource<T> = { status: 'loading' } | { status: 'error' } | { status: 'success'; data: T }

export function usePortalResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ load: typeof load; version: number; value: Resource<T> }>()
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ load, version, value: { status: 'success', data } }) },
      () => { if (!controller.signal.aborted) setResult({ load, version, value: { status: 'error' } }) },
    )
    return () => controller.abort()
  }, [load, version])
  const state: Resource<T> = result?.load === load && result.version === version ? result.value : { status: 'loading' }
  return { state, retry: () => setVersion((current) => current + 1) }
}
