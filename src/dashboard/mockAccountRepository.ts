import { creationOptions, validateCreation } from './creationConfig'
import type { AccountCreationRequest, AccountCreationResult, CreationDraft } from './creationDomain'
import type { TradingAccount } from './domain'

export const accountStorePrefix = 'foxnance.demo-accounts.v1.'
export const accountStoreEvent = 'foxnance:demo-accounts-changed'
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
const keyPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
export function validRequestKey(key: string) { return typeof key === 'string' && keyPattern.test(key) }

function accountId(request: AccountCreationRequest) { return 'sim-' + request.idempotencyKey }
function result(request: AccountCreationRequest): AccountCreationResult {
  return { request, accountId: accountId(request) }
}

function validRecord(value: unknown, ownerId: string): value is AccountCreationRequest {
  if (!value || typeof value !== 'object') return false
  const r = value as AccountCreationRequest
  const d = r.configuration
  return r.ownerId === ownerId && validRequestKey(r.idempotencyKey) && r.id === 'request-' + r.idempotencyKey &&
    (r.status === 'pending' || r.status === 'completed') && typeof r.createdAt === 'string' &&
    Number.isFinite(Date.parse(r.createdAt)) && !!d && typeof d.typeId === 'string' &&
    typeof d.leverage === 'string' && (d.kind === 'live' || d.kind === 'demo') &&
    (d.platform === 'MT5' || d.platform === 'WebTrader') && d.currency === 'USD' &&
    Object.keys(validateCreation(d, 'eligible', creationOptions)).length === 0 &&
    r.status === (d.kind === 'live' ? 'pending' : 'completed')
}

export function createdAccount(request: AccountCreationRequest): TradingAccount {
  const draft = request.configuration
  const type = creationOptions.types.find((item) => item.id === draft.typeId)
  if (!type) throw new Error('Account type unavailable')
  const minor = draft.kind === 'demo' ? draft.virtualBalanceMinor ?? 0 : 0
  const money = { minor, currency: draft.currency }
  return {
    id: accountId(request), reference: 'SIM-' + (draft.kind === 'live' ? 'L-' : 'D-') + request.idempotencyKey.slice(0, 8).toUpperCase(),
    name: type.title, kind: draft.kind, platform: draft.platform, leverage: draft.leverage,
    balance: money, equity: money, usedMargin: { minor: 0, currency: draft.currency },
    status: draft.kind === 'live' ? 'pending' : 'active', createdAt: request.createdAt,
  }
}

// Local synthetic records only. Storage is never a production authorization boundary.
export class MockAccountRepository {
  private memory = new Map<string, AccountCreationRequest[]>()
  private unavailable = new Set<string>()
  private storage: () => StoragePort | null
  private notify: () => void
  constructor(storage: () => StoragePort | null, notify: () => void = () => {}) {
    this.storage = storage
    this.notify = notify
  }

  private key(ownerId: string) { return accountStorePrefix + encodeURIComponent(ownerId) }
  read(ownerId: string): AccountCreationRequest[] {
    const key = this.key(ownerId)
    if (this.unavailable.has(key)) return this.memory.get(key) ?? []
    let raw: string | null
    try {
      const storage = this.storage()
      if (!storage) throw new Error('Storage unavailable')
      raw = storage.getItem(key)
    } catch {
      this.unavailable.add(key)
      return this.memory.get(key) ?? []
    }
    if (raw === null) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every((item) => validRecord(item, ownerId))) throw new Error('Stored demo data is invalid')
    const records = parsed as AccountCreationRequest[]
    this.memory.set(key, records)
    return records
  }

  async create(ownerId: string, draft: CreationDraft, idempotencyKey: string): Promise<AccountCreationResult> {
    if (!validRequestKey(idempotencyKey)) throw new Error('Invalid request reference')
    if (Object.keys(validateCreation(draft, 'eligible', creationOptions)).length) throw new Error('Invalid configuration')
    const configuration: CreationDraft = {
      kind: draft.kind, typeId: draft.typeId, platform: draft.platform, currency: draft.currency,
      leverage: draft.leverage, virtualBalanceMinor: draft.virtualBalanceMinor,
    }
    const write = () => {
      const key = this.key(ownerId)
      const records = this.read(ownerId)
      const previous = records.find((item) => item.idempotencyKey === idempotencyKey)
      if (previous) {
        if (JSON.stringify(previous.configuration) !== JSON.stringify(configuration)) throw new Error('Request reference already used')
        return result(previous)
      }
      const request: AccountCreationRequest = {
        id: 'request-' + idempotencyKey, idempotencyKey, ownerId,
        configuration, status: draft.kind === 'live' ? 'pending' : 'completed',
        createdAt: new Date().toISOString(),
      }
      const next = [...records, request]
      try {
        const storage = this.storage()
        if (!storage || this.unavailable.has(key)) throw new Error('Storage unavailable')
        storage.setItem(key, JSON.stringify(next))
      } catch { this.unavailable.add(key) }
      this.memory.set(key, next)
      this.notify()
      return result(request)
    }
    // Serialize same-origin writes where Web Locks is available.
    if (typeof window !== 'undefined' && window.navigator.locks) return window.navigator.locks.request(this.key(ownerId), write)
    return write()
  }

  accounts(ownerId: string) { return this.read(ownerId).map(createdAccount) }
  request(ownerId: string, id: string) {
    const found = this.read(ownerId).find((item) => item.id === id)
    return found ? result(found) : null
  }
}

export const mockAccountRepository = new MockAccountRepository(
  () => typeof window === 'undefined' ? null : window.localStorage,
  () => window.dispatchEvent(new Event(accountStoreEvent)),
)
