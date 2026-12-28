import { creationOptions, validateCreation } from './creationConfig'
import type { AccountCreationService, CreationEligibility } from './creationDomain'
import { MockAccountRepository, mockAccountRepository } from './mockAccountRepository'

export function createMockAccountCreation(
  repository: MockAccountRepository,
  authorize: (id: string) => boolean,
  eligibilityFor: (id: string) => CreationEligibility = () => 'verification_required',
): AccountCreationService {
  function check(id: string, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!authorize(id)) throw new Error('Demo client is unavailable')
  }
  return {
    async options(signal) { signal.throwIfAborted(); return creationOptions },
    async eligibility(id, signal) { check(id, signal); return eligibilityFor(id) },
    validate: validateCreation,
    async submit(id, draft, key, signal) {
      check(id, signal)
      const errors = validateCreation(draft, eligibilityFor(id), creationOptions)
      if (Object.keys(errors).length) throw new Error('Account configuration is unavailable')
      return repository.create(id, draft, key)
    },
    async request(id, requestId, signal) { check(id, signal); return repository.request(id, requestId) },
  }
}
export const mockAccountCreation = createMockAccountCreation(mockAccountRepository, (id) => id === 'demo-client')
