import { assertTransition, defaultVerificationDraft, eligibilityForStatus, validateVerification, verificationRequirements } from './kycConfig'
import type { VerificationDecision, VerificationDraft, VerificationRecord, VerificationRequest, VerificationService, VerificationStatus } from './kycDomain'
import { browserMockStorage, withMockLock, type MockStoragePort } from './mockStorage'

export const kycStorePrefix = 'foxnance.demo-kyc.v1.'
export const kycStoreEvent = 'foxnance:demo-kyc-changed'
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const statuses: VerificationStatus[] = ['not_started', 'in_progress', 'pending_review', 'additional_information', 'approved', 'rejected', 'restricted']

function cleanDraft(draft: VerificationDraft): VerificationDraft {
  if (!['personal', 'identity', 'address', 'review'].includes(draft.step) ||
    (draft.profileId !== '' && !verificationRequirements.profiles.some((p) => p.id === draft.profileId)) ||
    !verificationRequirements.identityTypes.some((t) => t.id === draft.identity) ||
    !verificationRequirements.addressTypes.some((t) => t.id === draft.address) ||
    !Array.isArray(draft.identitySamples) || draft.identitySamples.length > 2) throw new Error('Invalid demo draft')
  function sample(s: VerificationDraft['identitySamples'][number]) {
    if (!s || !['sample-a', 'sample-b'].includes(s.sampleId) ||
      ![...verificationRequirements.identityTypes, ...verificationRequirements.addressTypes].some((t) => t.id === s.category) ||
      !['front', 'back', 'single'].includes(s.side)) throw new Error('Invalid sample')
    return { sampleId: s.sampleId, category: s.category, side: s.side }
  }
  return { profileId: draft.profileId, identity: draft.identity, identitySamples: draft.identitySamples.map(sample),
    address: draft.address, addressSample: draft.addressSample ? sample(draft.addressSample) : null, step: draft.step }
}
function empty(ownerId: string): VerificationRecord {
  return { version: 1, ownerId, status: 'not_started', draft: null, requests: [] }
}

// This pure decision boundary is for future authorized server adapters and isolated tests.
// The client service never exposes a review operation.
export function applyVerificationDecision(record: VerificationRecord, decision: VerificationDecision,
  authority: { reviewerId: string; permissions: readonly string[] }, at: string): VerificationRecord {
  if (!authority.reviewerId || authority.reviewerId === record.ownerId || decision.reviewerId !== authority.reviewerId ||
    !authority.permissions.includes('kyc:review') || !['approved', 'rejected', 'additional_information'].includes(decision.outcome) || !Number.isFinite(Date.parse(at)) ||
    !decision.reason.trim() || !['personal', 'identity', 'address', 'review'].includes(decision.affectedStep)) throw new Error('Review permission required')
  assertTransition(record.status, decision.outcome)
  const last = record.requests.at(-1)
  if (!last) throw new Error('Request unavailable')
  const history = { status: decision.outcome, at, reviewerId: authority.reviewerId, reason: decision.reason, affectedStep: decision.affectedStep }
  return { ...record, status: decision.outcome, requests: record.requests.map((r) => r.id === last.id
    ? { ...r, status: decision.outcome, history: [...r.history, history] } : r) }
}

export class MockVerificationRepository {
  private memory = new Map<string, VerificationRecord>()
  private unavailable = new Set<string>()
  constructor(privateStorage: () => MockStoragePort | null, notify: () => void = () => {}) {
    this.storage = privateStorage
    this.notify = notify
  }
  private storage: () => MockStoragePort | null
  private notify: () => void
  private key(owner: string) { return kycStorePrefix + encodeURIComponent(owner) }
  read(owner: string): VerificationRecord {
    const key = this.key(owner)
    if (this.unavailable.has(key)) return this.memory.get(key) ?? empty(owner)
    let raw: string | null
    try {
      const storage = this.storage()
      if (!storage) throw new Error('Storage unavailable')
      raw = storage.getItem(key)
    } catch { this.unavailable.add(key); return this.memory.get(key) ?? empty(owner) }
    if (!raw) return empty(owner)
    const data = JSON.parse(raw) as VerificationRecord
    if (data.version !== 1 || data.ownerId !== owner || !statuses.includes(data.status) || !Array.isArray(data.requests)) throw new Error('Invalid demo record')
    if (data.draft) cleanDraft(data.draft)
    for (const r of data.requests) {
      if (r.ownerId !== owner || !r.id.startsWith('kyc-') || !uuid.test(r.id.slice(4)) ||
        !statuses.includes(r.status) || !Number.isFinite(Date.parse(r.submittedAt)) || !Array.isArray(r.history) ||
        r.history.some((h) => !statuses.includes(h.status) || !Number.isFinite(Date.parse(h.at)))) throw new Error('Invalid demo request')
      cleanDraft(r.draft)
    }
    this.memory.set(key, data)
    return data
  }
  private update(owner: string, change: (record: VerificationRecord) => VerificationRecord) {
    return withMockLock(this.key(owner), () => {
      const previous = this.read(owner)
      const next = change(previous)
      if (next === previous) return next
      const key = this.key(owner)
      try {
        const storage = this.storage()
        if (!storage || this.unavailable.has(key)) throw new Error('Storage unavailable')
        storage.setItem(key, JSON.stringify(next))
      } catch { this.unavailable.add(key) }
      this.memory.set(key, next)
      this.notify()
      return next
    })
  }
  save(owner: string, draft: VerificationDraft) {
    const safe = cleanDraft(draft)
    return this.update(owner, (r) => {
      if (r.status !== 'in_progress') assertTransition(r.status, 'in_progress')
      return { ...r, status: 'in_progress', draft: safe }
    })
  }
  async submit(owner: string, draft: VerificationDraft, key: string): Promise<VerificationRequest> {
    if (!uuid.test(key)) throw new Error('Invalid request reference')
    const safe = cleanDraft(draft)
    if (validateVerification(safe, 'review').length) throw new Error('Incomplete demo verification')
    const next = await this.update(owner, (r) => {
      const existing = r.requests.find((item) => item.id === 'kyc-' + key)
      if (existing) {
        if (JSON.stringify(existing.draft) !== JSON.stringify(safe)) throw new Error('Request reference already used')
        return r
      }
      assertTransition(r.status, 'pending_review')
      const at = new Date().toISOString()
      const request: VerificationRequest = { id: 'kyc-' + key, ownerId: owner, submittedAt: at,
        draft: safe, status: 'pending_review', history: [{ status: 'pending_review', at }] }
      return { ...r, status: 'pending_review', draft: null, requests: [...r.requests, request] }
    })
    const request = next.requests.find((r) => r.id === 'kyc-' + key)
    if (!request) throw new Error('Request unavailable')
    return request
  }
}

export const mockVerificationRepository = new MockVerificationRepository(browserMockStorage,
  () => window.dispatchEvent(new Event(kycStoreEvent)))

export function verificationEligibility(owner: string) {
  const verificationStatus = mockVerificationRepository.read(owner).status
  return { state: eligibilityForStatus(verificationStatus), verificationStatus }
}
export function createVerificationService(repository: MockVerificationRepository, authorize: (id: string) => boolean): VerificationService {
  function check(owner: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!authorize(owner)) throw new Error('Verification unavailable')
  }
  return {
    async requirements(signal) { signal.throwIfAborted(); return verificationRequirements },
    async current(owner, signal) { check(owner, signal); return repository.read(owner) },
    async saveDraft(owner, draft, signal) { check(owner, signal); return repository.save(owner, draft) },
    async submit(owner, draft, key, signal) { check(owner, signal); return repository.submit(owner, draft, key) },
    async eligibility(owner, signal) {
      check(owner, signal)
      const verificationStatus = repository.read(owner).status
      return { state: eligibilityForStatus(verificationStatus), verificationStatus }
    },
  }
}
export const mockVerification = createVerificationService(mockVerificationRepository, (id) => id === 'demo-client')
export { defaultVerificationDraft }
