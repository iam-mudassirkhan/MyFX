import { useEffect, useRef, type ReactNode } from 'react'

export function PortalMenu({ label, trigger, children, className = '' }: {
  label: string
  trigger: ReactNode
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  useEffect(() => {
    function closeOutside(event: PointerEvent | FocusEvent) {
      const menu = ref.current
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [])
  return (
    <details
      className={'portal-menu ' + className}
      ref={ref}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && ref.current?.open) {
          event.stopPropagation()
          ref.current.open = false
          summary.current?.focus()
        }
      }}
    >
      <summary ref={summary} aria-label={label} className="portal-menu-trigger">{trigger}</summary>
      <div className="portal-menu-popover" onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('a, button') && ref.current) {
          ref.current.open = false
          summary.current?.focus()
        }
      }}>{children}</div>
    </details>
  )
}
