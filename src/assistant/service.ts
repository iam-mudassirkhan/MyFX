import { supportCategories, type SupportCategory } from '../dashboard/clientWorkspace/model'
import { isTopic } from './knowledge'
import { prompts } from './match'
import { assistantKey, clearAssistantSession } from './session'
import type { AgentRequest, SupportConversation, SupportNotification, Turn } from './contracts'

export const lifetime = 30 * 60_000
const maxTurns = 40
const validId = (s: unknown): s is string => typeof s === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s)
export const isCategory = (s: unknown): s is SupportCategory => supportCategories.some(([id]) => id === s)
const uuid = () => crypto.randomUUID()

export function validDetails(name: string, email: string) {
  return name.trim().length >= 2 && name.length <= 80 && email.length <= 254 &&
    /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.trim())
}

function waiting(chat: SupportConversation, request: AgentRequest): SupportConversation {
  const notification: SupportNotification = {
    id: 'support.requested.' + request.id, requestId: request.id, conversationId: chat.id,
    type: 'support.requested', audience: 'SALES_AGENT', permission: 'live-support:accept', at: request.at,
  }
  return { ...chat, status: 'WAITING_FOR_AGENT', request, notification }
}

function fresh(): SupportConversation {
  return { id: uuid(), started: Date.now(), turns: [], status: 'BOT_ACTIVE' }
}

// Rebuild the event from a validated request. Never hydrate text, links, recipients or permissions.
function restore(owner: string, demo: boolean): SupportConversation {
  try {
    const raw = sessionStorage.getItem(assistantKey)
    if (!raw) return fresh()
    const s = JSON.parse(raw)
    const now = Date.now()
    if (s.version !== 1 || s.owner !== owner || s.demo !== demo || !validId(s.id) ||
        !Number.isSafeInteger(s.started) || s.started > now || now - s.started >= lifetime ||
        !Array.isArray(s.turns) || s.turns.length > maxTurns) throw Error()
    const turns = s.turns.map((turn: Turn) => {
      const { id, at, choices } = turn
      if (typeof id !== 'string' || !(isTopic(id) || Object.hasOwn(prompts,id)) ||
          !Number.isSafeInteger(at) || at < s.started || at > now ||
          (choices !== undefined && (!Array.isArray(choices) || choices.length > 3 ||
            !choices.every(c => typeof c === 'string' && isTopic(c))))) throw Error()
      return { id, at, choices }
    })
    const chat: SupportConversation = { id: s.id, started: s.started, turns, status: 'BOT_ACTIVE' }
    if (s.request) {
      const { id, category, at } = s.request
      if (!demo || !validId(id) || !isCategory(category) || !Number.isSafeInteger(at) || at < s.started || at > now) throw Error()
      return waiting(chat, { id, category, at, conversationId: chat.id })
    }
    return chat
  } catch {
    clearAssistantSession()
    return fresh()
  }
}

// One visitor, one tab, one pending request. Commit request + outbox as a single transition.
export function createAssistantService(owner: string, demo: boolean) {
  let chat = restore(owner, demo)
  function commit(next: SupportConversation) {
    chat = next
    const { id, started, turns, request } = chat
    try {
      sessionStorage.setItem(assistantKey, JSON.stringify({
        version: 1, owner, demo, id, started,
        turns: turns.map(({ id, at, choices }) => ({ id, at, choices })),
        request: request && { id: request.id, category: request.category, at: request.at },
      }))
    } catch { clearAssistantSession() }
    return chat
  }
  function reset() {
    clearAssistantSession()
    chat = fresh()
    return chat
  }
  return {
    current: () => chat,
    reset,
    reply(turn: Turn) {
      return commit({ ...chat, status: chat.request ? 'WAITING_FOR_AGENT' : 'BOT_ACTIVE', turns: [...chat.turns,turn].slice(-maxTurns) })
    },
    requestAgent(category: SupportCategory, description: string) {
      if (!demo || chat.request || !isCategory(category)) return chat
      return commit(waiting(chat, { id: uuid(), category, at: Date.now(), conversationId: chat.id,
        description: description.trim().slice(0,300) }))
    },
    cancel() {
      if (!chat.request) return chat
      return commit({ ...chat, request: undefined, notification: undefined, status: 'CANCELLED' })
    },
  }
}
