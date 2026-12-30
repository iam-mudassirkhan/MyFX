import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Greeting } from './Greeting'
import './launcher.css'
import { helpCenterPath, usePagePath } from '../routing'
import { SiteLink } from '../components/ui/SiteLink'

class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <span role="alert" className="fa-loading">Chat unavailable. <SiteLink href={helpCenterPath}>Visit Help Centre</SiteLink></span> : this.props.children
  }
}

const Assistant = lazy(() => import('./Assistant'))

export function AssistantLauncher() {
  const [panel, setPanel] = useState<'initial' | 'open' | 'minimized' | 'closed'>('initial')
  const dock = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const open = panel === 'open'
  const path = usePagePath()
  // Watch only the launcher's footprint. No page-wide scroll handler.
  useLayoutEffect(() => {
    const button = dock.current!
    let observer: IntersectionObserver
    function observe() {
      observer?.disconnect()
      button.style.removeProperty('--fa-lift')
      const rect = button.getBoundingClientRect()
      const covered = new Set<Element>()
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) covered.add(entry.target)
          else covered.delete(entry.target)
        }
        button.style.setProperty('--fa-lift', covered.size ? '92px' : '0px')
      }, { rootMargin: Math.floor(4 - rect.top) + 'px 0px 0px ' + Math.floor(4 - rect.left) + 'px' })
      document.querySelectorAll('.fx :is(a,button,input,select,textarea,iframe)').forEach(el => observer.observe(el))
    }
    observe()
    window.addEventListener('resize',observe)
    return () => { observer.disconnect(); window.removeEventListener('resize',observe) }
  }, [path])
  return <>
    <div ref={dock} className="fa-dock">
      <button ref={trigger} type="button" className="fa-launch" aria-label="Open Foxnance Assistant"
        aria-haspopup="dialog" aria-expanded={open} onClick={() => setPanel('open')}>
        <span className="fa-fox" aria-hidden="true" />
      </button>
      {panel === 'initial' && <Greeting launcher={trigger} />}
    </div>
    {panel !== 'initial' && <LoadBoundary><Suspense fallback={open && <span className="fa-loading" role="status">Opening assistant…</span>}>
      <Assistant panel={panel} dismiss={minimize => {
        setPanel(minimize ? 'minimized' : 'closed')
        trigger.current?.focus({ preventScroll: true })
      }} />
    </Suspense></LoadBoundary>}
  </>
}
