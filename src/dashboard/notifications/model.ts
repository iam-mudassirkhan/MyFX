import type { Timestamp } from '../domain'
export const categories = ['accounts', 'verification', 'funds', 'partner', 'promotions', 'security', 'support', 'platform', 'announcements'] as const
export type NoticeCategory = typeof categories[number]
export type Priority = 'general' | 'important' | 'critical'
export type NoticeTarget = { kind: 'account' | 'verification' | 'deposit' | 'withdrawal' | 'transfer' | 'commission' | 'referrals' | 'affiliate' | 'partner' | 'participation' | 'transactions' | 'support'; id?: string }
export interface Notice {
  id: string; sourceEventId: string; title: string; message: string; at: Timestamp
  category: NoticeCategory; priority: Priority; read: boolean; target?: NoticeTarget; announcementId?: string
}
export interface Announcement {
  id: string; title: string; summary: string; message: string
  category: 'Platform update' | 'Maintenance' | 'Service update' | 'General information'
  priority: Priority; publishedAt: Timestamp; startsAt: Timestamp; endsAt: Timestamp
  state: 'draft' | 'scheduled' | 'published' | 'expired' | 'withdrawn'
  audience: 'clients' | 'partners' | 'staff'; visibility: 'public' | 'hidden'
}
export interface NoticeQuery {
  search?: string; category?: NoticeCategory; read?: 'read' | 'unread'; priority?: Priority
  from?: string; to?: string; sort?: 'newest' | 'oldest'; page?: number; size?: number; announcementsOnly?: boolean
}
export interface NoticePage { items: Notice[]; total: number; page: number; pages: number; workspaceUnavailable?: boolean }
export interface NoticeSummary { total: number; unread: number; important: number; recent: Notice[]; workspaceUnavailable?: boolean }
export interface NotificationService {
  summary(owner: string, signal: AbortSignal): Promise<NoticeSummary>
  list(owner: string, query: NoticeQuery, signal: AbortSignal): Promise<NoticePage>
  detail(owner: string, id: string, signal: AbortSignal): Promise<Notice | null>
  announcement(owner: string, id: string, signal: AbortSignal): Promise<Announcement | null>
  setRead(owner: string, id: string, read: boolean, signal: AbortSignal): Promise<void>
  markAllRead(owner: string, signal: AbortSignal): Promise<void>
  destination(owner: string, target: NoticeTarget, signal: AbortSignal): Promise<string | null>
}
export interface NotificationDependencies {
  legacy(owner: string, signal: AbortSignal): Promise<readonly Notice[]>
  events(owner: string, signal: AbortSignal): Promise<Notice[]>
  workspace?(owner: string, signal: AbortSignal): Promise<{
    notices: readonly Notice[]; promotionAllowed: (at: Timestamp) => boolean; unavailable: boolean
  }>
  resolve(owner: string, target: NoticeTarget, signal: AbortSignal): Promise<boolean>
  authorized(owner: string): boolean
}
export const categoryLabels: Record<NoticeCategory, string> = {
  accounts: 'Trading accounts', verification: 'KYC & verification', funds: 'Funds & transactions',
  partner: 'IB & partnerships', promotions: 'Promotions & bonuses', security: 'Account & security',
  support: 'Support', platform: 'Platform & system', announcements: 'Announcements',
}
export const priorityLabels: Record<Priority, string> = { general: 'General', important: 'Important', critical: 'Critical' }
