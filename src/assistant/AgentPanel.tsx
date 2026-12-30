import { useState, type FormEvent } from 'react'
import { ArrowLeft, Check, Headset } from 'lucide-react'
import { supportCategories, type SupportCategory } from '../dashboard/clientWorkspace/model'
import { isCategory, validDetails } from './service'
import type { SupportConversation, SupportVisitor } from './contracts'
import { isTopic, topics } from './knowledge'
import { Links } from './Conversation'

interface Props {
  visitor: SupportVisitor
  demo: boolean
  chat: SupportConversation
  back: () => void
  navigate: () => void
  request: (category: SupportCategory, description: string) => void
  cancel: () => void
}
export function AgentPanel({ visitor, demo, chat, back, navigate, request, cancel }: Props) {
  const [error, setError] = useState('')
  const last = chat.turns.at(-1)?.id
  const category = last && isTopic(last) ? topics[last].category : 'general'
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const selected = data.get('category')
    if (!visitor.name && !validDetails(String(data.get('name') ?? ''),String(data.get('email') ?? ''))) {
      setError('Enter a sample name and a valid email such as alex@example.com.')
      return
    }
    if (!isCategory(selected)) return setError('Choose a support category.')
    request(selected,String(data.get('description') ?? ''))
  }
  return <div className="fa-scroll fa-handoff">
    <button className="fa-back" onClick={back}><ArrowLeft size={16} />Back to chat</button>
    {!demo ? <>
      <h3>Live chat is unavailable</h3>
      <p>There’s no connected agent service. Browse the Help Centre or review Contact Us. The preview enquiry form cannot send messages.</p>
      <Links links={['Help Centre','Contact us']} navigate={navigate} />
    </> : chat.request ? <div role="status" className="fa-confirm">
      <Check size={32} />
      <h3>Demo request created</h3>
      <p>Pending in this tab only. No agent has been contacted. You can minimize this chat or cancel the request.</p>
      <div>Conversation reference<strong>{chat.id}</strong></div>
      <button className="fa-secondary" onClick={cancel}>Cancel request</button>
    </div> : <>
      <h3>Talk to a Live Agent</h3>
      <p>Demo only. Use fictional details. This simulates a request in this tab. No agent will receive it.</p>
      <form autoComplete="off" noValidate onSubmit={submit}>
        {visitor.name ? <p>Demo profile · {visitor.name}</p> : <>
          <label>Name<input name="name" placeholder="Alex Morgan" maxLength={80} required /></label>
          <label>Email address<input name="email" type="email" placeholder="alex@example.com" maxLength={254} required /></label>
        </>}
        <label>Support category<select name="category" defaultValue={category}>
          {supportCategories.map(([id,label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        <label>Short description (optional)<textarea name="description" maxLength={300} rows={2}
          placeholder={last ? 'Your chat is included in this session.' : 'What do you need help with?'} /></label>
        <small>Keep passwords, codes, financial details and IDs private.</small>
        {error && <p role="alert">{error}</p>}
        <button className="fa-primary"><Headset size={17} />Create demo request</button>
      </form>
    </>}
  </div>
}
