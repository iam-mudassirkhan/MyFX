import { browserMockStorage, withMockLock, type MockStoragePort } from '../mockStorage'
import type { PortalNotification } from '../domain'
import { campaignStoreKey, readCampaignCatalog } from './catalog'
import type { BenefitState, Campaign, CampaignState, CampaignView, Eligibility, Participation, ParticipationState,
  PromotionalBenefit, PromotionService, PromotionSnapshot, StatusEvent } from './model'

export const promotionPrefix = 'foxnance.demo-promotions.v1.'
export const promotionEvent = 'foxnance:promotions-changed'
export interface EligibilityContext { kyc: 'approved' | 'pending' | 'required' | 'restricted'; activeLive: boolean; partner: boolean; currency: string }
type Dependencies = {
  context(owner: string, signal: AbortSignal): Promise<EligibilityContext>
  authorize(owner: string): boolean
  storage?: () => MockStoragePort | null
  notify?: () => void
  clock?: () => Date
  campaigns?: readonly Campaign[]
  catalogStorage?: () => MockStoragePort | null
}
type Book = { version: 1; owner: string; participations: Participation[]; benefits: PromotionalBenefit[] }
const pTransitions: Record<ParticipationState, readonly ParticipationState[]> = {
  requested: ['pending_review', 'cancelled'], pending_review: ['accepted', 'rejected', 'cancelled'],
  accepted: ['active', 'expired'], active: ['completed', 'expired', 'cancelled'], completed: [], rejected: [], cancelled: [], expired: [],
}
const bTransitions: Record<BenefitState, readonly BenefitState[]> = {
  pending: ['approved', 'revoked', 'expired'], approved: ['awarded', 'revoked', 'expired'],
  awarded: ['expired', 'revoked'], expired: [], revoked: [],
}
const dateValid = (v: string) => typeof v === 'string' && Number.isFinite(Date.parse(v))
export function availability(c: Campaign, now: Date): CampaignState {
  if (!dateValid(c.start) || !dateValid(c.end) || Date.parse(c.end) < Date.parse(c.start)) return 'cancelled'
  if (c.state === 'draft' || c.state === 'paused' || c.state === 'cancelled' || c.state === 'expired') return c.state
  if (now.getTime() < Date.parse(c.start)) return 'scheduled'
  if (now.getTime() > Date.parse(c.end)) return 'expired'
  return c.state === 'scheduled' || c.state === 'active' ? 'active' : 'cancelled'
}
export function eligibility(c: Campaign, state: CampaignState, context: EligibilityContext, previous: Participation | null): Eligibility {
  if (state !== 'active' || c.visibility !== 'public') return { state: 'unavailable', reasons: ['This campaign is not currently available.'] }
  if (previous) return { state: 'participating', reasons: ['A participation record already exists for this campaign.'] }
  const r = c.requirements
  if (r.kycApproved && context.kyc === 'pending') return { state: 'pending', reasons: ['Verification is awaiting review.'] }
  const reasons: string[] = []
  if (r.kycApproved && context.kyc !== 'approved') reasons.push('Approved demo verification is required.')
  if (r.activeLiveAccount && !context.activeLive) reasons.push('An active live account is required.')
  if (r.activePartner && !context.partner) reasons.push('An active partner profile is required.')
  if (r.currency && r.currency !== context.currency) reasons.push('The configured currency is not supported.')
  return { state: reasons.length ? 'not_eligible' : 'eligible', reasons }
}
// Server-only operations in a future adapter must verify real permissions and audit each transition.
export function transitionParticipation(p: Participation, next: ParticipationState, at: string, authorized: boolean): Participation {
  if (!authorized || !pTransitions[p.status].includes(next) || !dateValid(at) || Date.parse(at) < Date.parse(p.history.at(-1)!.at))
    throw Error('Participation transition unavailable')
  return { ...p, status: next, history: [...p.history, { status: next, at }] }
}
export function transitionBenefit(b: PromotionalBenefit, next: BenefitState, at: string, authorized: boolean): PromotionalBenefit {
  if (!authorized || !bTransitions[b.status].includes(next) || !dateValid(at) || Date.parse(at) < Date.parse(b.history.at(-1)!.at))
    throw Error('Benefit transition unavailable')
  return { ...b, status: next, history: [...b.history, { status: next, at }] }
}
function validHistory<S extends string>(history: StatusEvent<S>[], status: S, transitions: Record<S, readonly S[]>) {
  if (!Array.isArray(history) || !history.length || history.at(-1)?.status !== status) return false
  return history.every((e, i) => dateValid(e.at) && Object.hasOwn(transitions, e.status) &&
    (!i || (transitions[history[i - 1].status].includes(e.status) && Date.parse(e.at) >= Date.parse(history[i - 1].at))))
}
const idPattern = /^[a-zA-Z0-9-]{8,100}$/
export function createPromotionService(deps: Dependencies): PromotionService {
  const catalog = () => deps.campaigns ?? readCampaignCatalog(deps.catalogStorage).campaigns
  const terms = () => deps.campaigns ? deps.campaigns.map(c=>c.terms) : readCampaignCatalog(deps.catalogStorage).terms
  const storage = deps.storage ?? browserMockStorage
  const now = deps.clock ?? (() => new Date())
  const memory = new Map<string, string>()
  const visible = (c: Campaign) => c.visibility === 'public' && c.state !== 'draft' && c.state !== 'cancelled'
  const key = (owner: string) => promotionPrefix + encodeURIComponent(owner)
  function check(owner: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!deps.authorize(owner)) throw Error('Promotions unavailable')
  }
  function seed(owner: string): Book {
    // Historical synthetic records are deliberately separate from all financial repositories.
    const p: Participation = { id: 'part-sample-archive', owner, campaignId: 'archive', termsId: 'terms-archive',
      termsVersion: 'demo-v1', acceptedAt: '2024-05-01T09:00:00Z', status: 'completed', benefitId: 'benefit-sample-archive',
      history: [{ status: 'requested', at: '2024-05-01T09:00:00Z' }, { status: 'pending_review', at: '2024-05-01T09:01:00Z' },
        { status: 'accepted', at: '2024-05-02T09:00:00Z' }, { status: 'active', at: '2024-05-02T09:01:00Z' },
        { status: 'completed', at: '2024-06-01T09:00:00Z' }] }
    const b: PromotionalBenefit = { id: p.benefitId, owner, campaignId: p.campaignId, participationId: p.id,
      kind: 'recognition', status: 'expired', createdAt: p.acceptedAt,
      history: [{ status: 'pending', at: p.acceptedAt }, { status: 'expired', at: '2024-06-01T09:00:00Z' }] }
    return { version: 1, owner, participations: catalog().some(c => c.id === 'archive') ? [p] : [],
      benefits: catalog().some(c => c.id === 'archive') ? [b] : [] }
  }
  function read(owner: string): Book {
    let raw: string | null
    try { const store = storage(); raw = store ? store.getItem(key(owner)) : memory.get(owner) ?? null }
    catch { throw Error('Promotion storage unavailable') }
    if (!raw) return seed(owner)
    const b = JSON.parse(raw) as Book
    if (b.version !== 1 || b.owner !== owner || !Array.isArray(b.participations) || !Array.isArray(b.benefits)) throw Error('Invalid promotion data')
    const ids = new Set<string>(), campaignIds = new Set<string>(), benefitIds = new Set<string>()
    for (const p of b.participations) {
      const c = catalog().find(x => x.id === p.campaignId)
      if (!c || p.owner !== owner || !idPattern.test(p.id) || ids.has(p.id) || campaignIds.has(p.campaignId) ||
        !terms().some(t=>t.campaignId===p.campaignId && t.id===p.termsId && t.version===p.termsVersion) || !dateValid(p.acceptedAt) || !validHistory(p.history, p.status, pTransitions) ||
        p.history[0].status !== 'requested' || benefitIds.has(p.benefitId)) throw Error('Invalid participation')
      ids.add(p.id); campaignIds.add(p.campaignId); benefitIds.add(p.benefitId)
    }
    const seen = new Set<string>()
    for (const v of b.benefits) {
      const p = b.participations.find(x => x.id === v.participationId)
      if (!p || v.owner !== owner || p.benefitId !== v.id || p.campaignId !== v.campaignId || seen.has(v.id) ||
        !['recognition', 'access'].includes(v.kind) || !dateValid(v.createdAt) ||
        !validHistory(v.history, v.status, bTransitions) || v.history[0].status !== 'pending') throw Error('Invalid benefit')
      seen.add(v.id)
    }
    if (seen.size !== b.participations.length) throw Error('Missing benefit')
    return b
  }
  function view(c: Campaign, b: Book, context: EligibilityContext, time: Date): CampaignView {
    const p = b.participations.find(x => x.campaignId === c.id) ?? null
    const state = availability(c, time)
    return { campaign: c, availability: state, participation: p, eligibility: eligibility(c, state, context, p) }
  }
  async function snapshot(owner: string, signal: AbortSignal): Promise<PromotionSnapshot> {
    check(owner, signal)
    const context = await deps.context(owner, signal)
    signal.throwIfAborted()
    const b = read(owner), time = now()
    const resolved=catalog()
    return { campaigns: resolved.filter(visible).map(c => view(c, b, context, time)), participations: b.participations, benefits: b.benefits,
      historicalCampaigns:resolved.filter(c=>!visible(c) && b.participations.some(p=>p.campaignId===c.id))
        .map(c=>({id:c.id,title:'Archived campaign'})) }
  }
  return {
    snapshot,
    async details(owner, id, signal) { return (await snapshot(owner, signal)).campaigns.find(v => v.campaign.id === id) ?? null },
    async participation(owner, id, signal) {
      const s = await snapshot(owner, signal), p = s.participations.find(x => x.id === id)
      const benefit = s.benefits.find(x => x.id === p?.benefitId), campaign = catalog().find(x => x.id === p?.campaignId)
      if(!p || !benefit || !campaign) return null
      if(visible(campaign)) return {participation:p,benefit,campaign:{id:campaign.id,title:campaign.title,benefit:campaign.benefit}}
      const accepted=terms().find(t=>t.id===p.termsId && t.version===p.termsVersion && t.campaignId===p.campaignId)
      return accepted?{participation:p,benefit,campaign:{id:campaign.id,title:'Archived campaign',
        benefit:{kind:benefit.kind,description:'Historical non-financial benefit'}}}:null
    },
    async participate(owner, request, signal) {
      check(owner, signal)
      if (!idPattern.test(request.requestId) || request.accepted !== true) throw Error('Accept the displayed demo terms first.')
      return withMockLock(campaignStoreKey,()=>withMockLock(key(owner), async () => {
        check(owner, signal)
        const context = await deps.context(owner, signal)
        signal.throwIfAborted()
        const b = read(owner), c = catalog().find(x => x.id === request.campaignId && visible(x))
        if (!c) throw Error('Campaign unavailable.')
        const existing = b.participations.find(p => p.id === 'part-' + request.requestId)
        if (existing) {
          if (existing.campaignId !== c.id || existing.termsVersion !== request.termsVersion) throw Error('Request reference already used.')
          return existing
        }
        if (c.terms.version !== request.termsVersion || c.terms.campaignId !== c.id) throw Error('Terms changed. Review the current terms.')
        const current = view(c, b, context, now())
        if (current.eligibility.state !== 'eligible') throw Error(current.eligibility.reasons[0] ?? 'Participation unavailable.')
        const at = now().toISOString(), id = 'part-' + request.requestId, benefitId = 'benefit-' + request.requestId
        const p: Participation = { id, owner, campaignId: c.id, termsId: c.terms.id, termsVersion: c.terms.version,
          acceptedAt: at, status: 'requested', history: [{ status: 'requested', at }], benefitId }
        const next = transitionParticipation(p, 'pending_review', at, true)
        const benefit: PromotionalBenefit = { id: benefitId, owner, campaignId: c.id, participationId: id,
          kind: c.benefit.kind, status: 'pending', createdAt: at, history: [{ status: 'pending', at }] }
        const raw = JSON.stringify({ ...b, participations: [...b.participations, next], benefits: [...b.benefits, benefit] })
        try { const store = storage(); if (store) store.setItem(key(owner), raw); else memory.set(owner, raw) }
        catch { throw Error('Unable to save the demo request. Please retry.') }
        deps.notify?.()
        return next
      }))
    },
    async activity(owner, signal): Promise<PortalNotification[]> {
      check(owner, signal)
      return read(owner).participations.flatMap(p => {
        // The preloaded archive is history, not a newly delivered notification.
        if (p.id === 'part-sample-archive') return []
        const c = catalog().find(x => x.id === p.campaignId)
        if (!c || !visible(c)) return []
        return p.history.filter(h => h.status !== 'requested').map(h => ({
          id: 'promotion-' + p.id + '-' + h.status, title: 'Promotion · ' + h.status.replaceAll('_', ' '),
          description: c.title + ' · simulated participation', at: h.at, read: false,
          href: '/client/promotions/participation/' + p.id, linkLabel: 'View participation',
        }))
      })
    },
  }
}
