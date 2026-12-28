// Shared local demonstration storage. Never a production security boundary.
export type MockStoragePort = Pick<Storage, 'getItem' | 'setItem'>
export function browserMockStorage(): MockStoragePort | null {
  return typeof window === 'undefined' ? null : window.localStorage
}
export function withMockLock<T>(key: string, work: () => T): Promise<T> {
  if (typeof window !== 'undefined' && window.navigator.locks) return window.navigator.locks.request(key, work)
  return Promise.resolve().then(work)
}
