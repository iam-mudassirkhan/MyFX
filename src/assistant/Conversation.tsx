import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, ArrowLeftRight, BookOpen, ChartCandlestick, ChevronRight,
  CirclePlus, Columns2, Ellipsis, Globe, Handshake, Headphones, Monitor, PlayCircle, ShieldCheck } from 'lucide-react'
import { SiteLink } from '../components/ui/SiteLink'
import { isTopic, pages, topics, type Page, type Topic } from './knowledge'
import type { SupportConversation, Turn } from './contracts'
import { prompts } from './match'

const quick = [
  ['open', 'Open a Trading Account', CirclePlus], ['compare','Compare Trading Accounts',Columns2],
  ['demo','Open a Demo Account',PlayCircle], ['funds','Deposits & Withdrawals',ArrowLeftRight],
  ['kyc','KYC Verification',ShieldCheck], ['platforms','MT5 & WebTrader',Monitor],
  ['conditions','Trading Conditions',ChartCandlestick], ['markets','Markets & Instruments',Globe],
  ['partner','IB & Partnerships',Handshake], ['academy','Foxnance Academy',BookOpen],
  ['contact','Contact Support',Headphones],
] as const

type SelectTopic = (id: Topic) => void
function QuickActions({ select }: { select: SelectTopic }) {
  const [all, expand] = useState(false)
  return <div className="fa-topics">
    <h3>{all ? 'Support topics' : 'Popular topics'}</h3>
    {quick.slice(0,all ? quick.length : 4).map(([id,label,Icon]) =>
      <button key={id} onClick={() => select(id)}><Icon size={17} />{label}<ChevronRight size={15} /></button>)}
    {!all && <button onClick={() => expand(true)}><Ellipsis size={17} />More topics<ChevronRight size={15} /></button>}
  </div>
}

export function Links({ links, navigate }: { links: Page[]; navigate: () => void }) {
  return <div className="fa-links">{links.map(label =>
    <SiteLink key={label} href={pages[label]} onClick={navigate}>{label}<ArrowUpRight size={15} /></SiteLink>)}</div>
}

function Stamp({ at, visitor }: { at: number; visitor?: boolean }) {
  const date = new Date(at)
  return <div className="fa-stamp">{visitor ? 'You' : 'Foxnance Assistant'}
    <time dateTime={date.toISOString()}>{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
  </div>
}

function Exchange({ turn, navigate }: { turn: Turn; navigate: () => void }) {
  const { id, at } = turn
  const reply = isTopic(id) ? topics[id] : prompts[id]
  return <>
    <div className="fa-visitor"><Stamp at={at} visitor />
      <p>{turn.question ?? (isTopic(id) ? topics[id].question : 'Previous question')}</p>
    </div>
    <div className="fa-bot"><Stamp at={at} />
      <p>{reply.answer}</p>
      {reply.links.length > 0 && <Links links={reply.links} navigate={navigate} />}
    </div>
  </>
}

export function Messages({ chat, browse, select, navigate }: {
  chat: SupportConversation; browse: boolean; select: SelectTopic; navigate: () => void
}) {
  const scroll = useRef<HTMLDivElement>(null)
  const last = chat.turns.at(-1)
  const related = last && (last.choices ?? (isTopic(last.id) ? topics[last.id] : prompts[last.id]).related)
  useLayoutEffect(() => {
    const box = scroll.current!
    const target = box.querySelector<HTMLElement>(browse ? '.fa-topics' : '.fa-bot:last-child')
    box.scrollTo({ top: last && target ? target.offsetTop - 16 : 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [last,browse])
  return <div className="fa-scroll" ref={scroll} tabIndex={0} aria-label="Conversation history" role="region">
    <div role="log" aria-label="Assistant messages" aria-live="polite" aria-relevant="additions">
      <div className="fa-bot fa-welcome">
        <p>Hello! Welcome to Foxnance. How can I help you today?</p>
        <time dateTime={new Date(chat.started).toISOString()}>{new Date(chat.started).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</time>
      </div>
      {chat.turns.map(turn => <Exchange key={turn.at} turn={turn} navigate={navigate} />)}
    </div>
    {browse || !last ? <QuickActions select={select} /> :
      <div className="fa-suggest">{related?.filter(isTopic).map(id =>
        <button key={id} onClick={() => select(id)}>{topics[id].question}</button>)}</div>}
  </div>
}

export function Composer({ send }: { send: (value: string) => void }) {
  const [text, setText] = useState('')
  function submit() {
    if (!text.trim()) return
    send(text.trim())
    setText('')
  }
  return <div className="fa-compose">
    <div>
      <textarea rows={1} maxLength={500} aria-label="Message" aria-describedby="fa-privacy"
        placeholder="Ask a question…" value={text} onChange={e => setText(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            submit()
          }
        }} />
      <button aria-label="Send message" disabled={!text.trim()} onClick={submit}><ArrowUp size={20} /></button>
    </div>
    <small id="fa-privacy">{text.length > 440 ? text.length + '/500 · ' : ''}Never share passwords, codes, payment details or IDs.</small>
  </div>
}
