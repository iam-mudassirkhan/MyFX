import { useEffect, useState } from 'react'
import { demoServices } from '../demoServices'

export function useWorkspaceIdentity(owner: string | null, revision: number) {
  const [identity, setIdentity] = useState<{ owner: string; name: string }>()
  useEffect(() => {
    if (!owner) return
    const controller = new AbortController()
    void demoServices.workspace.profile.get(owner, controller.signal).then(profile => {
      if (!controller.signal.aborted) setIdentity({ owner, name: profile.displayName })
    }).catch(() => {})
    return () => controller.abort()
  }, [owner, revision])
  return identity?.owner === owner ? identity.name : undefined
}
