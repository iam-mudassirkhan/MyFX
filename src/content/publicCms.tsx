import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import { dashboardDemoEnabled } from '../dashboard/config'
import { baseline, type ContentFields, type ContentId } from './cmsCatalog'
import { cmsEvent, cmsKey, resolvedFields, settleCmsSchedules } from './cmsStore'

export const CmsContentContext=createContext<Partial<Record<ContentId,ContentFields>>|null>(null)
function subscribe(notify:()=>void) {
  if(!dashboardDemoEnabled) return ()=>{}
  const storage=(e:StorageEvent)=>{if(e.key===null || e.key===cmsKey) notify()}
  window.addEventListener(cmsEvent,notify);window.addEventListener('storage',storage)
  return ()=>{window.removeEventListener(cmsEvent,notify);window.removeEventListener('storage',storage)}
}
function snapshot() {
  if(!dashboardDemoEnabled) return null
  try {return window.localStorage.getItem(cmsKey)} catch {return null}
}
const serverSnapshot=()=>null
export function useCmsContent(id:ContentId):ContentFields {
  const preview=useContext(CmsContentContext),raw=useSyncExternalStore(subscribe,snapshot,serverSnapshot)
  useEffect(()=>{
    if(!dashboardDemoEnabled || preview) return
    const settle=()=>{void settleCmsSchedules().catch(()=>{})}
    settle()
    const timer=window.setInterval(settle,30000)
    return ()=>window.clearInterval(timer)
  },[preview])
  return preview?.[id]??(dashboardDemoEnabled?resolvedFields(id,raw):baseline(id))
}
