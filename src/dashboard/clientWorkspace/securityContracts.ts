// Future server adapter contract. No implementation or credentials are provided by the demo.
export type SecurityChallenge = { reference: string; expiresAt: string }
export type SecuritySession = { id: string; deviceLabel: string; createdAt: string; lastActiveAt: string; current: boolean }
export type SecurityEvent = { id: string; type: string; at: string }
export type SecurityReceipt = { reference: string; status: 'pending' | 'completed' }

export interface FutureClientSecurityService {
  reauthenticate(input: { password: string }, signal: AbortSignal): Promise<SecurityChallenge>
  changePassword(input: { challenge: string; newPassword: string }, signal: AbortSignal): Promise<SecurityReceipt>
  requestContactVerification(input: { challenge: string; kind: 'email' | 'phone'; value: string }, signal: AbortSignal): Promise<SecurityChallenge>
  verifyContact(input: { reference: string; code: string }, signal: AbortSignal): Promise<SecurityReceipt>
  beginMfaEnrollment(input: { challenge: string }, signal: AbortSignal): Promise<SecurityChallenge>
  verifyMfa(input: { reference: string; code: string }, signal: AbortSignal): Promise<SecurityReceipt>
  recoverMfa(input: { recoveryReference: string; code: string }, signal: AbortSignal): Promise<SecurityReceipt>
  removeMfa(input: { challenge: string; verificationReference: string }, signal: AbortSignal): Promise<SecurityReceipt>
  listSessions(signal: AbortSignal): Promise<SecuritySession[]>
  revokeSession(id: string, challenge: string, signal: AbortSignal): Promise<SecurityReceipt>
  loginActivity(signal: AbortSignal): Promise<SecurityEvent[]>
  securityAlerts(signal: AbortSignal): Promise<SecurityEvent[]>
  requestAccountRecovery(input: { identifier: string }, signal: AbortSignal): Promise<SecurityReceipt>
}
