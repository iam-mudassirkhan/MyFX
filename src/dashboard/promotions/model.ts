import type { PortalNotification, Timestamp } from '../domain'

export type CampaignState = 'draft' | 'scheduled' | 'active' | 'paused' | 'expired' | 'cancelled'
export type Category = 'Welcome' | 'Loyalty' | 'Partner' | 'Seasonal'
export type ParticipationState = 'requested' | 'pending_review' | 'accepted' | 'active' | 'completed' | 'rejected' | 'cancelled' | 'expired'
export type BenefitState = 'pending' | 'approved' | 'awarded' | 'expired' | 'revoked'
export type EligibilityState = 'eligible' | 'not_eligible' | 'pending' | 'participating' | 'unavailable'
export interface PromotionTerms {
  id: string; version: string; campaignId: string; effectiveAt: Timestamp; conditions: readonly string[]
}
export interface Campaign {
  id: string; title: string; description: string; category: Category; artwork: 'gift' | 'trophy' | 'partner' | 'calendar'
  start: Timestamp; end: Timestamp; state: CampaignState; visibility: 'public' | 'hidden'
  requirements: { kycApproved?: boolean; activeLiveAccount?: boolean; activePartner?: boolean; currency?: 'USD' }
  benefit: { kind: 'recognition' | 'access'; description: string }
  terms: PromotionTerms; featured?: boolean
}
export interface Eligibility { state: EligibilityState; reasons: readonly string[] }
export interface StatusEvent<S extends string> { status: S; at: Timestamp; reason?: string }
export interface Participation {
  id: string; owner: string; campaignId: string; termsId: string; termsVersion: string; acceptedAt: Timestamp
  status: ParticipationState; history: StatusEvent<ParticipationState>[]; benefitId: string
}
export interface PromotionalBenefit {
  id: string; owner: string; campaignId: string; participationId: string; kind: 'recognition' | 'access'
  status: BenefitState; createdAt: Timestamp; history: StatusEvent<BenefitState>[]
}
export interface CampaignView { campaign: Campaign; eligibility: Eligibility; participation: Participation | null; availability: CampaignState }
export interface PromotionSnapshot { campaigns: CampaignView[]; participations: Participation[]; benefits: PromotionalBenefit[];
  historicalCampaigns: {id:string;title:string}[] }
export interface PromotionService {
  snapshot(owner: string, signal: AbortSignal): Promise<PromotionSnapshot>
  details(owner: string, id: string, signal: AbortSignal): Promise<CampaignView | null>
  participation(owner: string, id: string, signal: AbortSignal): Promise<{ participation: Participation; benefit: PromotionalBenefit; campaign: Pick<Campaign,'id'|'title'|'benefit'> } | null>
  participate(owner: string, request: { campaignId: string; termsVersion: string; accepted: boolean; requestId: string }, signal: AbortSignal): Promise<Participation>
  activity(owner: string, signal: AbortSignal): Promise<PortalNotification[]>
}
export const participationLabels: Record<ParticipationState, string> = {
  requested: 'Requested', pending_review: 'Pending review', accepted: 'Accepted', active: 'Active', completed: 'Completed',
  rejected: 'Rejected', cancelled: 'Cancelled', expired: 'Expired',
}
export const eligibilityLabels: Record<EligibilityState, string> = {
  eligible: 'Eligible', not_eligible: 'Not eligible', pending: 'Eligibility pending', participating: 'Already participating', unavailable: 'Unavailable',
}
