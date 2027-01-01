import type { Permission, PortalServices, PortalSession, TradingAccount, Money } from '../domain'
import type { HistoryQuery, HistoryTransaction } from '../transactionDomain'
import { hasPermission } from '../permissions'
import { demoProfile } from '../demoProfile'
import { browserMockStorage, readMockRecord, writeMockRecord, withMockLock, type MockStoragePort } from '../mockStorage'
import type { createClientDirectory, DirectoryClient } from './clientDirectory'
import type { createApprovalCenter } from './approvalCenter'

export const tradingOversightKey = 'foxnance.demo-trading-oversight.v1'
export const tradingOversightEvent = 'foxnance:trading-oversight-changed'
export type OversightAction = 'flag' | 'clear' | 'note' | 'restriction-request' | 'suspension-request'
export type OversightEvent = {
  id: string; accountId: string; ownerId: string; ownerReference: string; actor: string; at: string
  action: OversightAction; previous: boolean; next: boolean; reason: string; version: number
}
export type OversightState = { flagged: boolean; version: number; events: OversightEvent[] }
export type OversightInput = { operationId: string; accountId: string; expectedVersion: number; action: OversightAction; reason: string }
export type TradingRow = { account: TradingAccount; owner: Pick<DirectoryClient, 'id' | 'reference' | 'name'>;
  request: { id: string; status: 'pending' | 'completed' } | null }
export type TradingQuery = { search?: string; kind?: '' | TradingAccount['kind']; status?: '' | TradingAccount['status'];
  type?: string; owner?: string; platform?: string; from?: string; to?: string; pending?: boolean
  sort?: 'reference' | 'owner' | 'created' | 'status'; direction?: 'asc' | 'desc'; page?: number; size?: number }
export type TradingFinancial = { balance: Money | null; equity: Money | null; reserved: Money | null; available: Money | null }
const actions: readonly OversightAction[] = ['flag','clear','note','restriction-request','suspension-request']
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const validReason = (v: unknown): v is string => typeof v === 'string' && v.trim().length >= 3 && v.trim().length <= 500 &&
  !Array.from(v).some(c => c.charCodeAt(0) < 32 && ![9,10,13].includes(c.charCodeAt(0)))
let writes: Promise<unknown> = Promise.resolve()
function locked<T>(work: () => Promise<T>): Promise<T> {
  const next = writes.then(async () => await withMockLock(tradingOversightKey, work))
  writes = next.catch(() => {})
  return next
}
export function tradingAccountPath(id: string) { return '/super-admin/trading-accounts/' + encodeURIComponent(id) }

export function createTradingManagement(session: PortalSession, services: PortalServices,
  directory: ReturnType<typeof createClientDirectory>, approvals: ReturnType<typeof createApprovalCenter>,
  storage: () => MockStoragePort | null = browserMockStorage,
  notify = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(tradingOversightEvent)) }) {
  function auth(permission: Permission, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!hasPermission(session, 'trading-accounts:view') || !hasPermission(session, permission) ||
      session.user.id !== demoProfile('SUPER_ADMIN').id) throw new Error('Trading account access required.')
  }
  async function all(signal: AbortSignal): Promise<TradingRow[]> {
    auth('trading-accounts:view', signal)
    const clients: DirectoryClient[] = []
    let page = 1, pages: number
    do {
      const result = await directory.list({page, size:50}, signal)
      clients.push(...result.items.filter(c => c.source === 'shared'))
      pages = result.pages; page++
    } while (page <= pages)
    const groups = await Promise.all(clients.map(async owner => {
      const [accounts, requests] = await Promise.all([services.accounts.list(owner.id, signal),
        services.accounts.creation.requests(owner.id, signal)])
      const valid = requests.filter(r => r.ownerId === owner.id)
      return accounts.items.map(account => {
        const request = valid.find(r => 'sim-' + r.idempotencyKey === account.id)
        return { account, owner:{id:owner.id, reference:owner.reference, name:owner.name},
          request: request ? {id:request.id, status:request.status} : null }
      })
    }))
    signal.throwIfAborted()
    const rows = groups.flat()
    // Ambiguous IDs are unavailable rather than resolved to an arbitrary owner.
    const counts = new Map<string, number>()
    rows.forEach(r => counts.set(r.account.id, (counts.get(r.account.id) ?? 0) + 1))
    return rows.filter(r => counts.get(r.account.id) === 1)
  }
  async function resolve(id: string, signal: AbortSignal): Promise<TradingRow | null> {
    const row = (await all(signal)).find(r => r.account.id === id)
    if (!row) return null
    const account = await services.accounts.detail(row.owner.id, id, signal)
    return account && account.id === id ? {...row, account} : null
  }
  async function required(id: string, signal: AbortSignal) {
    const row = await resolve(id, signal)
    if (!row) throw new Error('Account unavailable.')
    return row
  }
  function read(): OversightEvent[] {
    const raw = readMockRecord(storage, tradingOversightKey).raw
    if (raw === null) return []
    try {
      const s = JSON.parse(raw) as {schema: number; events: OversightEvent[]}
      if (!s || s.schema !== 1 || !Array.isArray(s.events)) throw Error()
      const ids = new Set<string>(), states = new Map<string, {flag: boolean; version: number}>()
      for (const e of s.events) {
        const old = states.get(e.accountId) ?? {flag:false, version:0}
        if (!e || !uuid.test(e.id) || ids.has(e.id) || typeof e.accountId !== 'string' || !e.accountId ||
          typeof e.ownerId !== 'string' || !e.ownerId || typeof e.ownerReference !== 'string' ||
          e.actor !== demoProfile('SUPER_ADMIN').id || !Number.isFinite(Date.parse(e.at)) ||
          !actions.includes(e.action) || !validReason(e.reason) || e.version !== old.version + 1 ||
          e.previous !== old.flag || e.next !== (e.action === 'flag' ? true : e.action === 'clear' ? false : old.flag) ||
          e.action === 'flag' && old.flag || e.action === 'clear' && !old.flag) throw Error()
        ids.add(e.id); states.set(e.accountId, {flag:e.next, version:e.version})
      }
      return s.events
    } catch { throw new Error('Account oversight records are invalid.') }
  }
  function state(id: string): OversightState {
    const events = read().filter(e => e.accountId === id)
    return {flagged:events.at(-1)?.next ?? false, version:events.length, events:events.slice().reverse()}
  }
  function filter(rows: TradingRow[], q: TradingQuery) {
    const term = q.search?.trim().toLowerCase() ?? ''
    return rows.filter(({account:a, owner:o, request:r}) =>
      (!term || [a.reference,a.name,o.reference,o.name].some(v => v.toLowerCase().includes(term))) &&
      (!q.kind || a.kind === q.kind) && (!q.status || a.status === q.status) &&
      (!q.type || a.name === q.type) && (!q.owner || o.reference.toLowerCase() === q.owner.toLowerCase()) &&
      (!q.platform || a.platform === q.platform) && (!q.from || !!a.createdAt && a.createdAt.slice(0,10) >= q.from) &&
      (!q.to || !!a.createdAt && a.createdAt.slice(0,10) <= q.to) && (!q.pending || r?.status === 'pending'))
  }
  function summary(rows: TradingRow[]) {
    return { total:rows.length, activeLive:rows.filter(r => r.account.kind === 'live' && r.account.status === 'active').length,
      demo:rows.filter(r => r.account.kind === 'demo').length, pending:rows.filter(r => r.request?.status === 'pending').length }
  }
  return {
    async listAccounts(q: TradingQuery, signal: AbortSignal) {
      const allRows = await all(signal), rows = filter(allRows, q)
      const sort = q.sort ?? 'reference', dir = q.direction === 'desc' ? -1 : 1
      const value = (r: TradingRow) => sort === 'owner' ? r.owner.name : sort === 'created' ? r.account.createdAt ?? '' :
        sort === 'status' ? r.account.status : r.account.reference
      rows.sort((a,b) => dir * value(a).localeCompare(value(b)) || a.account.id.localeCompare(b.account.id))
      const size = [10,25,50].includes(q.size ?? 10) ? q.size ?? 10 : 10
      const pages = Math.max(1, Math.ceil(rows.length / size)), page = Math.min(pages, Math.max(1, Math.floor(q.page || 1)))
      return {items:rows.slice((page-1)*size,page*size), total:rows.length, page, pages, summary:summary(allRows),
        types:[...new Set(allRows.map(r => r.account.name))].sort()}
    },
    async getAccountSummary(q: TradingQuery, signal: AbortSignal) { return summary(filter(await all(signal), q)) },
    getAccount: resolve,
    async getAccountOwner(id: string, signal: AbortSignal) { return (await resolve(id, signal))?.owner ?? null },
    async getAccountFinancialSummary(id: string, signal: AbortSignal): Promise<TradingFinancial> {
      const row = await required(id, signal)
      if (row.request?.status === 'pending' && row.account.kind === 'live') return {balance:null,equity:null,reserved:null,available:null}
      const funds = row.account.kind === 'live' ? (await services.withdrawals.accounts(row.owner.id, signal))
        .find(f => f.account.id === id)?.funds : undefined
      return {balance:row.account.balance, equity:row.account.equity, reserved:funds?.reserved ?? null, available:funds?.available ?? null}
    },
    async getAccountTransactions(id: string, query: HistoryQuery, signal: AbortSignal) {
      auth('trading-accounts:history:view', signal)
      const row = await required(id, signal)
      const page = await services.history.list(row.owner.id, {...query, accountId:id, limit:Math.min(50, query.limit ?? 10)}, signal)
      if (page.items.some(t => t.accountId !== id && t.destinationId !== id)) throw new Error('Transaction scope is unavailable.')
      const items: HistoryTransaction[] = page.items
        .map(({id,type,accountId,destinationId,accountReference,destinationReference,amount,requested,fee,status,createdAt,updatedAt,history,method}) =>
          ({id,type,accountId,destinationId,accountReference,destinationReference,amount,requested,fee,status,createdAt,updatedAt,history,method}))
      return {items, total:page.total, nextCursor:page.nextCursor}
    },
    async getAccountActivity(id: string, signal: AbortSignal) {
      auth('trading-accounts:history:view', signal)
      const row = await required(id, signal)
      return row.account.createdAt ? [{label:row.request ? 'Account request recorded' : 'Account record created', at:row.account.createdAt}] : []
    },
    async getApproval(id: string, signal: AbortSignal) {
      const row = await required(id, signal)
      if (!row.request || row.account.kind !== 'live' || !hasPermission(session, 'approvals:view')) return null
      const item = await approvals.get('account~' + row.request.id, signal)
      return item && item.clientId === row.owner.id ? item : null
    },
    async getManagementState(id: string, signal: AbortSignal) {
      auth('trading-accounts:review', signal)
      await required(id, signal)
      const s = state(id)
      return {...s, events:hasPermission(session,'trading-accounts:history:view') ? s.events : []}
    },
    async getManagementHistory(id:string,signal:AbortSignal) {
      auth('trading-accounts:history:view',signal)
      await required(id,signal)
      return state(id).events
    },
    async manage(input: OversightInput, signal: AbortSignal) {
      auth(input.action === 'note' ? 'trading-accounts:notes:create' : 'trading-accounts:review', signal)
      auth('trading-accounts:review', signal)
      if (!actions.includes(input.action) || !uuid.test(input.operationId) || !validReason(input.reason) ||
        !Number.isSafeInteger(input.expectedVersion)) throw new Error('Provide a valid action and reason (3–500 characters).')
      return locked(async () => {
        auth('trading-accounts:review', signal)
        const row = await required(input.accountId, signal), events = read(), s = state(input.accountId)
        if (events.some(e => e.id === input.operationId)) throw new Error('Operation already submitted.')
        if (s.version !== input.expectedVersion) throw new Error('Account oversight changed. Close and reopen to review the latest state.')
        if (input.action === 'flag' && s.flagged || input.action === 'clear' && !s.flagged ||
          ['restriction-request','suspension-request'].includes(input.action) && s.events.some(e => e.action === input.action))
          throw new Error('This action has already been recorded or is unavailable.')
        const event: OversightEvent = {id:input.operationId, accountId:row.account.id, ownerId:row.owner.id,
          ownerReference:row.owner.reference, actor:session.user.id, at:new Date().toISOString(), action:input.action,
          previous:s.flagged, next:input.action === 'flag' ? true : input.action === 'clear' ? false : s.flagged,
          reason:input.reason.trim(), version:s.version+1}
        signal.throwIfAborted()
        const {port} = readMockRecord(storage, tradingOversightKey)
        writeMockRecord(port, tradingOversightKey, {schema:1, events:[...events,event]})
        notify()
        return event
      })
    },
  }
}
