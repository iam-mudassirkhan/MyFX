import { useCallback, useEffect, useRef, useState } from 'react'
import { Search as Lens, X } from 'lucide-react'
import { SiteLink } from '../../components/ui/SiteLink'
import { usePortalResource } from '../usePortalResource'
import { ResourceStatus } from '../ResourceStatus'
import type { PlatformService } from './domain'
import { destinations } from './navigation'

export function Search({ service, revision }: { service: PlatformService; revision: number }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 200)
    return () => clearTimeout(timer)
  }, [query])
  const load = useCallback((signal: AbortSignal) => service.search(term,signal),[term,service])
  const {state,retry} = usePortalResource(load,revision)
  return <div className="sa-search" role="search" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }} onKeyDown={e => {
    if (e.key === 'Escape') { input.current?.focus(); setOpen(false) }
    if (['ArrowDown','ArrowUp','Enter'].includes(e.key)) {
      const links = Array.from(e.currentTarget.querySelectorAll('a'))
      if (e.key === 'Enter') {
        if (e.target === input.current && open) links[0]?.click()
        return
      }
      e.preventDefault()
      setOpen(true)
      const index = links.indexOf(e.target as HTMLAnchorElement)
      const next = e.key === 'ArrowDown' ? index+1 : index < 0 ? links.length-1 : index-1
      ;(links[next] ?? input.current)?.focus()
    }
  }}>
    <Lens size={16} aria-hidden />
    <input ref={input} aria-label="Search platform" placeholder="Search users, accounts, transactions…"
      value={query} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
      onChange={e => { setQuery(e.target.value); setOpen(true) }} />
    {query && <button aria-label="Clear search" onClick={() => {setQuery(''); input.current?.focus()}}><X size={16} /></button>}
    {open && query.trim() && <div className="sa-results" aria-live="polite">
      {term !== query.trim() || state.status === 'loading' ? <p>Searching…</p> : state.status === 'error'
        ? <ResourceStatus status="error" retry={retry} /> : state.data.items.length === 0 ? <p>No matching records.</p>
        : state.data.items.map(r => <SiteLink key={r.module+':'+r.id} href={r.href ?? destinations[r.module].path}
          onMouseDown={e=>{if(e.button===0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) e.preventDefault()}}
          onClick={() => { setQuery(''); setOpen(false) }}>
          <strong>{r.label}</strong> · {r.detail}<small>{r.id} · {r.module}</small>
        </SiteLink>)}
    </div>}
  </div>
}
