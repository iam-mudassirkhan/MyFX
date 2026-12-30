import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Modal({
  children,
  onClose,
  drawer = false,
  className = '',
}: {
  children: ReactNode
  onClose: () => void
  drawer?: boolean
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Close while still attached so the browser restores focus to the trigger.
  useLayoutEffect(() => {
    const dialog = ref.current!
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-dialog-initial-focus]')?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
      dialog.close()
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-heading"
      className={(drawer ? 'drawer' : 'modal') + (className ? ' ' + className : '')}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
    >
      <div className="dialog-body">
        <button className="circle close" aria-label="Close" onClick={onClose}>
          <X size={19} />
        </button>
        {children}
      </div>
    </dialog>
  )
}
