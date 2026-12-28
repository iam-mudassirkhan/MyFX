import { CircleAlert, Clock3, FileCheck2, LockKeyhole, ShieldCheck } from 'lucide-react'
import type { VerificationStatus } from './kycDomain'

export const statusIcons = {
  not_started: LockKeyhole, in_progress: FileCheck2, pending_review: Clock3,
  additional_information: CircleAlert, approved: ShieldCheck, rejected: CircleAlert, restricted: LockKeyhole,
}
export const statusGuidance: Record<VerificationStatus, string> = {
  not_started: 'Start the simulated verification process for live account eligibility.',
  in_progress: 'Your demo verification is saved. Continue when ready.',
  pending_review: 'Your demo verification is awaiting simulated review.',
  additional_information: 'Review the requested corrections and resubmit your demo information.',
  approved: 'Simulated verification is approved. Live account approval and provisioning remain separate.',
  rejected: 'Review the feedback and resubmit if permitted.',
  restricted: 'Verification and live account requests are unavailable in this demo scenario.',
}
