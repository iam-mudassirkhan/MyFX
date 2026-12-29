// Shared local demonstration storage. Never a production security boundary.
export type MockStoragePort = Pick<Storage, 'getItem' | 'setItem'>
export function browserMockStorage(): MockStoragePort | null {
  return typeof window === 'undefined' ? null : window.localStorage
}

export function readMockRecord(storage: () => MockStoragePort | null, key: string) {
  try {
    const port = storage()
    if (!port) throw new Error('Storage unavailable')
    return { port, raw: port.getItem(key) }
  } catch {
    throw new Error('Browser storage is unavailable. Please retry.')
  }
}

export function writeMockRecord(port: MockStoragePort, key: string, record: unknown) {
  try {
    port.setItem(key, JSON.stringify(record))
  } catch {
    throw new Error('Browser storage could not save the change. Please retry.')
  }
}

export function withMockLock<T>(key: string, work: () => T): Promise<T> {
  if (typeof window !== 'undefined' && window.navigator.locks) return window.navigator.locks.request(key, work)
  return Promise.resolve().then(work)
}
