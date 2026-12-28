import type { Timestamp } from './domain'

export type VerificationStatus = 'not_started' | 'in_progress' | 'pending_review' | 'additional_information' | 'approved' | 'rejected' | 'restricted'
export type VerificationStep = 'personal' | 'identity' | 'address' | 'review'
export type DocumentCategory = 'passport' | 'identity_card' | 'driving_licence' | 'utility_bill' | 'bank_statement' | 'other'
export type SampleDocument = { sampleId: 'sample-a' | 'sample-b'; category: DocumentCategory; side: 'front' | 'back' | 'single' }
export interface VerificationProfile {
  id: string
  firstName: string
  lastName: string
  birthDate: string
  residence: string
  nationality: string
  address: string
  city: string
  postalCode: string
}
export interface VerificationDraft {
  profileId: string
  identity: DocumentCategory
  identitySamples: SampleDocument[]
  address: DocumentCategory
  addressSample: SampleDocument | null
  step: VerificationStep
}
export interface VerificationDecision {
  outcome: 'approved' | 'rejected' | 'additional_information'
  reviewerId: string
  reason: string
  affectedStep: VerificationStep
}
export interface VerificationHistory {
  status: VerificationStatus
  at: Timestamp
  reviewerId?: string
  reason?: string
  affectedStep?: VerificationStep
}
export interface VerificationRequest {
  id: string
  ownerId: string
  submittedAt: Timestamp
  draft: VerificationDraft
  status: VerificationStatus
  history: VerificationHistory[]
}
export interface VerificationRecord {
  version: 1
  ownerId: string
  status: VerificationStatus
  draft: VerificationDraft | null
  requests: VerificationRequest[]
}
export interface VerificationRequirements {
  profiles: readonly VerificationProfile[]
  identityTypes: readonly { id: DocumentCategory; label: string; sides: boolean; description: string }[]
  addressTypes: readonly { id: DocumentCategory; label: string; description: string }[]
}
export interface AccountEligibility {
  state: 'eligible' | 'verification_required' | 'verification_pending' | 'restricted'
  verificationStatus: VerificationStatus
}
export interface VerificationService {
  requirements(signal: AbortSignal): Promise<VerificationRequirements>
  current(ownerId: string, signal: AbortSignal): Promise<VerificationRecord>
  saveDraft(ownerId: string, draft: VerificationDraft, signal: AbortSignal): Promise<VerificationRecord>
  submit(ownerId: string, draft: VerificationDraft, key: string, signal: AbortSignal): Promise<VerificationRequest>
  eligibility(ownerId: string, signal: AbortSignal): Promise<AccountEligibility>
}
// Future server-only boundary. Reviewer identity and permission must be verified by the server.
export interface VerificationReviewService {
  queue(reviewerId: string, signal: AbortSignal): Promise<readonly VerificationRequest[]>
  decide(reviewerId: string, requestId: string, decision: VerificationDecision, signal: AbortSignal): Promise<void>
}
// Future secure upload adapter. No file input or upload implementation exists in the demo.
export interface SecureVerificationUploadService {
  upload(requestId: string, file: Blob, signal: AbortSignal): Promise<{ documentId: string }>
}
