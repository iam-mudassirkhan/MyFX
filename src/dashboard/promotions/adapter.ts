import type { PortalServices } from '../domain'
import type { PromotionService } from './model'
import type { EligibilityContext } from './service'

export async function promotionContext(s:PortalServices,owner:string,signal:AbortSignal):Promise<EligibilityContext> {
  const [accounts, verification, partner] = await Promise.all([
    s.accounts.list(owner, signal), s.verification.eligibility(owner, signal), s.partner.read(owner, signal),
  ])
  return {
    kyc: verification.verificationStatus === 'approved' ? 'approved'
      : verification.state === 'verification_pending' ? 'pending'
      : verification.state === 'restricted' ? 'restricted' : 'required',
    activeLive: accounts.items.some(a => a.kind === 'live' && a.status === 'active'),
    partner: partner.profile.status === 'Active', currency: 'USD',
  }
}

// Lazy adapter keeps campaign configuration and persistence out of the portal entry chunk.
export function createPromotionAdapter(services: () => PortalServices): PromotionService {
  let instance: Promise<PromotionService> | undefined
  function get() {
    return instance ??= import('./service').then(({ createPromotionService, promotionEvent }) => createPromotionService({
      authorize: owner => owner === 'demo-client',
      notify: () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(promotionEvent)) },
      context: (owner,signal)=>promotionContext(services(),owner,signal),
    })).catch(error => { instance = undefined; throw error })
  }
  return {
    snapshot: (...args) => get().then(s => s.snapshot(...args)),
    details: (...args) => get().then(s => s.details(...args)),
    participation: (...args) => get().then(s => s.participation(...args)),
    participate: (...args) => get().then(s => s.participate(...args)),
    async activity(owner, signal) {
      signal.throwIfAborted()
      if (typeof window !== 'undefined') {
        try { if (!window.localStorage.getItem('foxnance.demo-promotions.v1.' + encodeURIComponent(owner))) return [] }
        catch { return [] }
      }
      return (await get()).activity(owner, signal)
    },
  }
}
