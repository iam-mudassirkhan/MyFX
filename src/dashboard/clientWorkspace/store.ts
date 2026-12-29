import { browserMockStorage, withMockLock, type MockStoragePort } from '../mockStorage'
import { supportCategories, ticketStatuses, type ClientWorkspaceRecord } from './model'

export const workspacePrefix = 'foxnance.demo-client-workspace.v1.'
export const workspaceEvent = 'foxnance:client-workspace-changed'
export const workspaceKey = (owner: string) => workspacePrefix + encodeURIComponent(owner)

export function createWorkspaceStore(storage: () => MockStoragePort | null = browserMockStorage,
  seed: (owner: string) => ClientWorkspaceRecord = initialWorkspace, notify = () => {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(workspaceEvent))
  }) {
  const memory = new Map<string, ClientWorkspaceRecord>()
  function read(owner: string): ClientWorkspaceRecord {
    const key = workspaceKey(owner), port = storage(), raw = port?.getItem(key)
    const record = raw ? JSON.parse(raw) as ClientWorkspaceRecord : memory.get(owner) ?? seed(owner)
    if (record.version !== 1 || record.owner !== owner || !Array.isArray(record.tickets) ||
      !Array.isArray(record.activity) || !Array.isArray(record.operations) || !record.preferences ||
      !Array.isArray(record.preferences.promotionMutePeriods) ||
      record.tickets.some(t => t.owner !== owner || !ticketStatuses.includes(t.status) ||
        !supportCategories.some(([id]) => id === t.category) || !Array.isArray(t.messages) ||
        t.messages.some(m => !['client', 'support'].includes(m.author)))) throw new Error('Stored demo workspace is invalid.')
    return structuredClone(record)
  }
  async function update<T>(owner: string, change: (record: ClientWorkspaceRecord) => T): Promise<T> {
    return withMockLock(workspaceKey(owner), () => {
      const record = read(owner), result = change(record)
      const port = storage()
      if (port) port.setItem(workspaceKey(owner), JSON.stringify(record))
      else memory.set(owner, record)
      notify()
      return result
    })
  }
  return { read, update }
}

function initialWorkspace(owner: string): ClientWorkspaceRecord {
  const at = '2025-01-20T10:00:00Z'
  return { version: 1, owner, mfaPreview: false, activity: [], operations: [],
    preferences: { language: 'en', timeZone: 'UTC', dateFormat: 'medium', numberFormat: 'en-US',
      promotionalInApp: true, promotionMutePeriods: [] },
    tickets: owner === 'demo-client' ? [{ id: 'SUP-DEMO-1001', reference: 'SUP-DEMO-1001', owner,
      subject: 'Understanding account reports', category: 'reports', status: 'awaiting_client',
      createdAt: at, updatedAt: '2025-01-20T11:00:00Z',
      messages: [
        { id: 'demo-message-1', author: 'client', text: 'Where can I find my sample statements?', at },
        { id: 'demo-message-2', author: 'support', text: 'Open Reports to review the available demonstration statements.', at: '2025-01-20T11:00:00Z' },
      ], history: [{ status: 'open', at }, { status: 'awaiting_client', at: '2025-01-20T11:00:00Z' }],
      seenSupportIds: [],
    }] : [] }
}

export const workspaceStore = createWorkspaceStore()
