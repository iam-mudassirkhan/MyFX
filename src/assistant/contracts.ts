import type { SupportCategory } from '../dashboard/clientWorkspace/model'
import type { Role } from '../dashboard/routes'
import type { Match } from './match'

export type ConversationStatus = 'BOT_ACTIVE' | 'WAITING_FOR_AGENT' | 'ASSIGNED' | 'ACTIVE' | 'RESOLVED' | 'CLOSED' | 'CANCELLED'
export type SupportVisitor = { owner: string; name?: string }
export type SupportMessage = { sender: 'visitor' | 'assistant' | 'agent'; text: string; at: number }
export type Turn = Match & { at: number; question?: string }
export type AgentRequest = {
  id: string; conversationId: string; category: SupportCategory; at: number
  description?: string
}
export type SupportNotification = {
  id: string; type: 'support.requested'; requestId: string; conversationId: string
  audience: Extract<Role, 'SALES_AGENT'>; permission: 'live-support:accept'; at: number
}
export type SupportConversation = {
  id: string; started: number; turns: Turn[]
  status: ConversationStatus; request?: AgentRequest; notification?: SupportNotification
}
export type AgentAvailability = 'unknown' | 'available' | 'unavailable'

// Future protected API only. No public queue reader or staff adapter.
export interface LiveSupportInbox {
  list(view: 'incoming' | 'active' | 'unassigned' | 'mine' | 'resolved' | 'history', cursor?: string):
    Promise<{ items: SupportConversation[]; next?: string }>
  counts(): Promise<{ pending: number; unread: number }>
  availability(): Promise<AgentAvailability>
  accept(id: string, expectedRevision: number): Promise<void>
  assign(id: string, agentId: string, expectedRevision: number): Promise<void>
  send(id: string, text: string, idempotencyKey: string): Promise<void>
  messages(id: string, cursor?: string): Promise<SupportMessage[]>
  markRead(id: string, throughMessageId: string): Promise<void>
  resolve(id: string): Promise<void>
  subscribe(onUpdate: (id: string, revision: number) => void): () => void
}
