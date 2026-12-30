import { useEffect } from 'react'
export function useUnsavedRole(dirty:boolean) {
  useEffect(()=>{
    if(!dirty) return
    const url=location.href
    const before=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    const pop=(e:PopStateEvent)=>{
      if(!window.confirm('Discard unsaved role changes?')) {
        e.stopImmediatePropagation();history.pushState(null,'',url)
      }
    }
    window.addEventListener('beforeunload',before)
    window.addEventListener('popstate',pop,true)
    return ()=>{window.removeEventListener('beforeunload',before);window.removeEventListener('popstate',pop,true)}
  },[dirty])
}
