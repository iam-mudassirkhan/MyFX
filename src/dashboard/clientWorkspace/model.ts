import type { Timestamp } from '../domain'

export const supportCategories = [
  ['registration', 'Account registration'], ['kyc', 'KYC and verification'],
  ['accounts', 'Trading accounts'], ['funds', 'Deposits and withdrawals'],
  ['transfers', 'Internal transfers'], ['platforms', 'Trading platforms'],
  ['partner', 'IB and partnerships'], ['promotions', 'Promotions and bonuses'],
  ['reports', 'Reports and statements'], ['security', 'Account security'],
  ['technical', 'Technical support'], ['general', 'General inquiries'],
] as const
export type SupportCategory = typeof supportCategories[number][0]
export const ticketStatuses = ['open', 'pending_review', 'in_progress', 'awaiting_client', 'resolved', 'closed'] as const
export type TicketStatus = typeof ticketStatuses[number]
export const ticketStatusLabels: Record<TicketStatus, string> = {
  open: 'Open', pending_review: 'Pending review', in_progress: 'In progress',
  awaiting_client: 'Awaiting client response', resolved: 'Resolved', closed: 'Closed',
}
export type RelatedKind = 'account' | 'verification' | 'deposit' | 'withdrawal' | 'transfer' | 'commission' | 'participation'
export type RelatedItem = { kind: RelatedKind; id?: string; label: string }
export type TicketInput = { subject: string; category: SupportCategory; description: string; related?: Omit<RelatedItem, 'label'> }
export type TicketMessage = { id: string; author: 'client' | 'support'; text: string; at: Timestamp }
export type Ticket = {
  id: string; reference: string; owner: string; subject: string; category: SupportCategory; status: TicketStatus
  related?: Omit<RelatedItem, 'label'>; createdAt: Timestamp; updatedAt: Timestamp; messages: TicketMessage[]
  history: { status: TicketStatus; at: Timestamp }[]; seenSupportIds: string[]
}
export type TicketQuery = { search?: string; category?: SupportCategory; status?: TicketStatus; sort?: 'newest' | 'oldest'; page?: number }
export type TicketPage = { items: Ticket[]; total: number; pages: number; page: number }
export type DisplayPreferences = {
  language: 'en'; timeZone: 'UTC' | 'Europe/London' | 'America/New_York' | 'Asia/Dubai'
  dateFormat: 'medium' | 'iso'; numberFormat: 'en-US' | 'en-GB'
  promotionalInApp: boolean; promotionMutePeriods: { from: string; to?: string }[]
}
export type SecurityActivity = { id: string; type: 'profile' | 'password_demo' | 'mfa_demo' | 'preferences' | 'contact_demo'; at: Timestamp }
export type ContactRequest = { id: string; kind: 'email' | 'phone'; status: 'pending'; at: Timestamp }
export type ClientWorkspaceRecord = {
  version: 1; owner: string; displayName?: string; preferences: DisplayPreferences
  tickets: Ticket[]; mfaPreview: boolean; activity: SecurityActivity[]
  operations: { key: string; result: string }[]; contactRequests?: ContactRequest[]
}
export interface ClientWorkspaceService {
  support: {
    related(owner: string, signal: AbortSignal): Promise<RelatedItem[]>
    list(owner: string, query: TicketQuery, signal: AbortSignal): Promise<TicketPage>
    detail(owner: string, id: string, signal: AbortSignal): Promise<Ticket | null>
    create(owner: string, input: TicketInput, key: string, signal: AbortSignal): Promise<Ticket>
    reply(owner: string, id: string, text: string, key: string, signal: AbortSignal): Promise<void>
    markSeen(owner: string, id: string, signal: AbortSignal): Promise<void>
    notices(owner: string, signal: AbortSignal): Promise<{ id: string; ticketId: string; title: string; at: Timestamp }[]>
  }
  profile: {
    get(owner: string, signal: AbortSignal): Promise<{ displayName: string; clientId: string; email: string; verification: string; partner: string; contactRequests: ContactRequest[] }>
    update(owner: string, displayName: string, signal: AbortSignal): Promise<void>
    requestContact(owner: string, kind: 'email' | 'phone', value: string, signal: AbortSignal): Promise<void>
  }
  security: {
    get(owner: string, signal: AbortSignal): Promise<{ mfaPreview: boolean; activity: SecurityActivity[] }>
    simulatePassword(owner: string, current: string, next: string, confirmation: string, signal: AbortSignal): Promise<void>
    setMfaPreview(owner: string, enabled: boolean, signal: AbortSignal): Promise<void>
  }
  preferences: {
    get(owner: string, signal: AbortSignal): Promise<DisplayPreferences>
    update(owner: string, input: Omit<DisplayPreferences, 'promotionMutePeriods'>, signal: AbortSignal): Promise<void>
  }
}
