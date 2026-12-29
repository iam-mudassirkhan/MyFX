import { useEffect, useRef, type ReactNode } from 'react'

export function PortalMenu({ label, trigger, children, className = '', description, closeOnAction = true, onOpenChange }: {
  label: string
  trigger: ReactNode
  children: ReactNode
  className?: string
  description?: string
  closeOnAction?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  useEffect(() => {
    let pointerInside = false
    let releaseTimer = 0
    function pointerDown(event: PointerEvent) {
      const menu = ref.current
      pointerInside = event.target instanceof Node && !!menu?.contains(event.target)
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false
    }
    function pointerUp() {
      // WebKit can focus an ancestor during a click on a menu link.
      window.clearTimeout(releaseTimer)
      releaseTimer = window.setTimeout(() => { pointerInside = false }, 0)
    }
    function focusOutside(event: FocusEvent) {
      const menu = ref.current
      if (!pointerInside && menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false
    }
    document.addEventListener('pointerdown', pointerDown)
    document.addEventListener('pointerup', pointerUp)
    document.addEventListener('pointercancel', pointerUp)
    document.addEventListener('focusin', focusOutside)
    return () => {
      window.clearTimeout(releaseTimer)
      document.removeEventListener('pointerdown', pointerDown)
      document.removeEventListener('pointerup', pointerUp)
      document.removeEventListener('pointercancel', pointerUp)
      document.removeEventListener('focusin', focusOutside)
    }
  }, [])
  return (
    <details
      className={'portal-menu ' + className}
      ref={ref}
      onToggle={event => onOpenChange?.(event.currentTarget.open)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && ref.current?.open) {
          event.stopPropagation()
          ref.current.open = false
          summary.current?.focus()
        }
      }}
    >
      <summary ref={summary} aria-label={label} aria-description={description} className="portal-menu-trigger">{trigger}</summary>
      <div className="portal-menu-popover" onClick={(event) => {
        if (event.target instanceof Element && event.target.closest(closeOnAction ? 'a, button' : 'a') && ref.current) {
          ref.current.open = false
          summary.current?.focus()
        }
      }}>{children}</div>
    </details>
  )
}
