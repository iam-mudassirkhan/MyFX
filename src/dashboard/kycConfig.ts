import type { AccountEligibility, VerificationDraft, VerificationRequirements, VerificationStatus, VerificationStep } from './kycDomain'

export const verificationRequirements: VerificationRequirements = {
  profiles: [{
    id: 'fictional-john', firstName: 'John', lastName: 'Doe', birthDate: '1990-04-15',
    residence: 'Sample Country', nationality: 'Sample Country', address: '123 Example Street',
    city: 'Sample City', postalCode: 'DEMO 001',
  }],
  identityTypes: [
    { id: 'passport', label: 'Passport', sides: false, description: 'Select one fictional passport sample.' },
    { id: 'identity_card', label: 'National Identity Card', sides: true, description: 'Select fictional front and back samples.' },
    { id: 'driving_licence', label: 'Driving Licence', sides: true, description: 'Select fictional front and back samples.' },
  ],
  addressTypes: [
    { id: 'utility_bill', label: 'Utility Bill', description: 'Select one fictional utility bill sample.' },
    { id: 'bank_statement', label: 'Bank Statement', description: 'Select one fictional bank statement sample.' },
    { id: 'other', label: 'Other Supporting Document', description: 'Select one fictional supporting document sample.' },
  ],
}
export const steps: readonly VerificationStep[] = ['personal', 'identity', 'address', 'review']
export const stepLabels: Record<VerificationStep, string> = {
  personal: 'Personal Information', identity: 'Identity Verification', address: 'Proof of Address', review: 'Review and Submit',
}
export const statusLabels: Record<VerificationStatus, string> = {
  not_started: 'Not Started', in_progress: 'In Progress', pending_review: 'Pending Review',
  additional_information: 'Additional Information Required', approved: 'Approved', rejected: 'Rejected', restricted: 'Restricted',
}
const transitions: Record<VerificationStatus, readonly VerificationStatus[]> = {
  not_started: ['in_progress'], in_progress: ['pending_review'],
  pending_review: ['approved', 'additional_information', 'rejected'],
  additional_information: ['in_progress'], rejected: ['in_progress'], approved: [], restricted: [],
}
export function canTransition(from: VerificationStatus, to: VerificationStatus) { return transitions[from].includes(to) }
export function assertTransition(from: VerificationStatus, to: VerificationStatus) {
  if (!canTransition(from, to)) throw new Error('Invalid verification transition')
}
export function defaultVerificationDraft(): VerificationDraft {
  return { profileId: '', identity: 'passport', identitySamples: [], address: 'utility_bill', addressSample: null, step: 'personal' }
}
export function validateVerification(draft: VerificationDraft, through: VerificationStep, requirements = verificationRequirements): string[] {
  const errors: string[] = []
  const index = steps.indexOf(through)
  if (!requirements.profiles.some((p) => p.id === draft.profileId)) errors.push('Select the fictional demo profile.')
  const identity = requirements.identityTypes.find((item) => item.id === draft.identity)
  if (index >= 1) {
    if (!identity) errors.push('Choose an identity document category.')
    else {
      const sides = identity.sides ? ['front', 'back'] : ['single']
      if (!sides.every((side) => draft.identitySamples.some((s) => s.category === identity.id && s.side === side && ['sample-a', 'sample-b'].includes(s.sampleId)))) errors.push('Select each required sample identity document.')
    }
  }
  if (index >= 2 && (!requirements.addressTypes.some((item) => item.id === draft.address) ||
    !draft.addressSample || draft.addressSample.category !== draft.address ||
    !['sample-a', 'sample-b'].includes(draft.addressSample.sampleId) || draft.addressSample.side !== 'single')) errors.push('Select a sample proof of address.')
  return errors
}
export function eligibilityForStatus(status: VerificationStatus): AccountEligibility['state'] {
  return status === 'approved' ? 'eligible' : status === 'pending_review' ? 'verification_pending' :
    status === 'restricted' ? 'restricted' : 'verification_required'
}
