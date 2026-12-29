import { ticketStatuses, type TicketStatus } from './model'
import { workspaceStore, type createWorkspaceStore } from './store'

type Store = ReturnType<typeof createWorkspaceStore>
// Separate synthetic administrative boundary. Never exposed through the client service or UI.
const transitions: Record<TicketStatus, readonly TicketStatus[]> = {
  open: ['pending_review', 'in_progress', 'closed'],
  pending_review: ['in_progress', 'awaiting_client', 'resolved', 'closed'],
  in_progress: ['awaiting_client', 'resolved', 'closed'],
  awaiting_client: ['in_progress', 'resolved', 'closed'],
  resolved: ['closed', 'pending_review'], closed: [],
}
export function createSyntheticSupportReviewer(authorize: (actor: string, owner: string) => boolean, store: Store = workspaceStore) {
  return {
    async update(actor: string, owner: string, id: string, change: { status?: TicketStatus; reply?: string }, signal: AbortSignal) {
      signal.throwIfAborted()
      if (!authorize(actor, owner)) throw new Error('Support review unavailable.')
      if (change.status && !ticketStatuses.includes(change.status)) throw new Error('Invalid status.')
      if (change.reply !== undefined && (change.reply.trim().length < 1 || change.reply.length > 2000)) throw new Error('Invalid reply.')
      await store.update(owner, record => {
        const ticket = record.tickets.find(t => t.id === id && t.owner === owner)
        if (!ticket || ticket.status === 'closed' || (change.status && !transitions[ticket.status].includes(change.status)))
          throw new Error('Ticket transition unavailable.')
        const at = new Date().toISOString()
        if (change.reply) ticket.messages.push({ id: 'support-' + crypto.randomUUID(), author: 'support', text: change.reply.trim(), at })
        if (change.status) { ticket.status = change.status; ticket.history.push({ status: change.status, at }) }
        if (change.reply || change.status) ticket.updatedAt = at
      })
    },
  }
}
