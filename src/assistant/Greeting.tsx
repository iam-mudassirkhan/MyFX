import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { X } from 'lucide-react'

export function Greeting({ launcher }: { launcher: RefObject<HTMLButtonElement | null> }) {
  const bubble = useRef<HTMLDivElement>(null)
  const [visible, show] = useState(false)

  // The wider greeting can reach a control to the left of the circular launcher.
  useLayoutEffect(() => {
    const card = bubble.current
    const dock = card?.parentElement
    if (!visible || !card || !dock) return
    const position = () => {
      dock.style.removeProperty('--fa-greeting-lift')
      const rect = dock.getBoundingClientRect()
      const left = rect.left - card.offsetWidth - 14
      const top = rect.top + (rect.height - card.offsetHeight) / 2
      const bottom = top + card.offsetHeight
      const targets = Array.from(document.querySelectorAll('.fx :is(a,button,input,textarea,select,iframe)'),
        el => el.getBoundingClientRect()).filter(r => r.width && r.left < rect.right && r.right > left)
      for (const lift of [0, 84, 168]) {
        if (top - lift < 8 || targets.some(r => r.bottom > top - lift && r.top < bottom - lift)) continue
        dock.style.setProperty('--fa-greeting-lift', lift + 'px')
        break
      }
    }
    position()
    window.addEventListener('resize',position)
    window.addEventListener('scrollend',position)
    return () => {
      window.removeEventListener('resize',position)
      window.removeEventListener('scrollend',position)
      dock.style.removeProperty('--fa-greeting-lift')
    }
  }, [visible])

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    const greeting = bubble.current
    let timer: number
    let repeat = false
    function cleanup() {
      clearTimeout(timer)
      window.removeEventListener('keydown', escape)
      document.removeEventListener('visibilitychange', schedule)
      greeting?.removeEventListener('click', stop)
    }
    function stop() {
      cleanup()
      show(false)
    }
    function schedule() {
      clearTimeout(timer)
      if (document.hidden) show(false)
      else timer = window.setTimeout(reveal, 650)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) stop()
    }
    function reveal() {
      if (document.hidden) return
      if (document.querySelector('dialog[open], input:focus, textarea:focus, select:focus')) {
        timer = window.setTimeout(reveal, 1000)
        return
      }
      show(true)
      function hide() {
        if (greeting?.matches(':hover, :focus-within')) {
          timer = window.setTimeout(hide, 1000)
          return
        }
        if (repeat || !motion.matches) return stop()
        show(false)
        repeat = true
        timer = window.setTimeout(reveal, 5500)
      }
      timer = window.setTimeout(hide, 6000)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    window.addEventListener('keydown', escape)
    greeting?.addEventListener('click', stop)
    return cleanup
  }, [])

  return <div ref={bubble} className="fa-greeting" data-visible={visible} inert={!visible}>
    <button className="fa-hello" onClick={() => launcher.current?.click()}>
      <strong>Hi, I’m your Foxnance Assistant.</strong>
      <span>How can I help you today?</span>
    </button>
    <button className="fa-dismiss" aria-label="Dismiss greeting"
      onClick={() => launcher.current?.focus({ preventScroll: true })}>
      <X size={16} aria-hidden="true" />
    </button>
  </div>
}
