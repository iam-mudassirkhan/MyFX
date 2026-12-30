import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Headset, LayoutGrid, Minus, RotateCcw, X } from 'lucide-react'
import { demoLoginAvailable } from '../auth/loginApi'
import { demoAuthentication } from '../dashboard/demoAuthentication'
import { Composer, Messages } from './Conversation'
import { AgentPanel } from './AgentPanel'
import { createAssistantService, lifetime } from './service'
import { topics, type Topic } from './knowledge'
import { match } from './match'
import type { SupportVisitor } from './contracts'
import './assistant.css'

type Props = { panel: 'open' | 'minimized' | 'closed'; dismiss: (minimize: boolean) => void }

export default function Assistant(props: Props) {
  const [visitor, setVisitor] = useState<SupportVisitor>()
  useEffect(() => {
    let active = true
    void demoAuthentication.restore().then(session => {
      if (active) setVisitor(demoLoginAvailable && session ?
        { owner: session.user.id, name: session.role === 'CLIENT' ? session.user.name : undefined } :
        { owner: 'guest' })
    })
    return () => { active = false }
  }, [])
  return visitor && <Session {...props} visitor={visitor} key={visitor.owner} />
}

function Window({ open, dismiss, reset, children }: {
  open: boolean; dismiss: Props['dismiss']; reset: () => void; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (!open) return
    const node = ref.current!
    const viewport = window.visualViewport
    const resize = () => {
      node.style.setProperty('--fa-height', (viewport?.height ?? innerHeight) + 'px')
      node.style.setProperty('--fa-top', (viewport?.offsetTop ?? 0) + 'px')
    }
    resize()
    viewport?.addEventListener('resize',resize)
    viewport?.addEventListener('scroll',resize)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node.showModal()
    node.focus({ preventScroll: true })
    return () => {
      viewport?.removeEventListener('resize',resize)
      viewport?.removeEventListener('scroll',resize)
      document.body.style.overflow = previous
      node.close()
    }
  }, [open])
  function close(minimize: boolean) {
    const node = ref.current
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return dismiss(minimize)
    const exit = node.animate([{opacity:1},{opacity:0,transform:'translateY(6px) scale(.99)'}],
      { duration:120, easing:'ease-in' })
    exit.onfinish = () => { if (node.open) dismiss(minimize) }
  }
  return <dialog className="fa-window" ref={ref} aria-labelledby="fa-title"
    onCancel={e => { e.preventDefault(); close(false) }}
    onClick={e => { if (e.target === ref.current) close(true) }}>
    <div className="fa-inner">
      <header>
        <span className="fa-fox" aria-hidden="true" />
        <div><h2 id="fa-title">Foxnance Assistant</h2><p>Virtual support assistant</p></div>
        <button aria-label="Start new conversation" title="Start new conversation" onClick={reset}><RotateCcw size={16} /></button>
        <button aria-label="Minimize chat" onClick={() => close(true)}><Minus size={19} /></button>
        <button aria-label="Close chat" onClick={() => close(false)}><X size={18} /></button>
      </header>
      {children}
    </div>
  </dialog>
}

function Session({ panel, dismiss, visitor }: Props & { visitor: SupportVisitor }) {
  const [service] = useState(() => createAssistantService(visitor.owner, demoLoginAvailable))
  const [chat, update] = useState(service.current)
  // Expire even while minimized. Remount contents to clear unsent inputs too.
  useEffect(() => {
    const expire = () => {
      if (Date.now() >= chat.started + lifetime) update(service.reset())
    }
    const timer = window.setTimeout(expire, Math.max(0,chat.started + lifetime - Date.now()))
    document.addEventListener('visibilitychange',expire)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',expire)
    }
  }, [chat.started,service])
  if (panel === 'closed') return null
  return <Chat key={chat.id} panel={panel} dismiss={dismiss} visitor={visitor} service={service}
    chat={chat} update={update} />
}

type Service = ReturnType<typeof createAssistantService>
type Chat = ReturnType<Service['current']>
function Chat({ panel, dismiss, visitor, service, chat, update }: Props & {
  visitor: SupportVisitor; service: Service; chat: Chat; update: (chat: Chat) => void
}) {
  const [view, setView] = useState<'messages' | 'topics' | 'agent' | 'reset'>(chat.request ? 'agent' : 'messages')
  const navigate = () => dismiss(false)
  const back = () => setView('messages')
  const agent = () => setView('agent')
  const select = (id: Topic) => {
    update(service.reply({ id, at: Date.now(), question: topics[id].question }))
    back()
  }
  function send(question: string) {
    const response = match(question)
    if (response === 'agent') return agent()
    update(service.reply({ ...response, question, at: Date.now() }))
    back()
  }
  return <Window open={panel === 'open'} dismiss={dismiss} reset={() => setView('reset')}>
    {view === 'reset' ? <div className="fa-scroll fa-handoff">
      <h3>Start a new conversation?</h3>
      <p>This clears your chat and cancels any pending demo request in this tab.</p>
      <button className="fa-primary" onClick={() => update(service.reset())}>Clear and start again</button>
      <button className="fa-secondary" onClick={back}>Keep conversation</button>
    </div> : view === 'agent' ? <AgentPanel key={chat.request?.id ?? 'form'} visitor={visitor} chat={chat}
      demo={demoLoginAvailable} back={back} navigate={navigate}
      request={(category, description) => update(service.requestAgent(category, description))}
      cancel={() => { update(service.cancel()); back() }} /> : <>
      <Messages chat={chat} browse={view === 'topics'} select={select} navigate={navigate} />
      <div className="fa-actions">
        <button aria-label="Browse Support Topics" onClick={() => setView('topics')}><LayoutGrid size={15} />Topics</button>
        <button onClick={agent}><Headset size={17} />{chat.request ? 'View pending request' : 'Talk to a Live Agent'}</button>
      </div>
      <Composer send={send} />
    </>}
  </Window>
}
