import type { Money, PortalServices, PortalSession, TradingAccount } from '../domain'
import type { VerificationStatus } from '../kycDomain'
import type { HistoryQuery, HistoryTransaction } from '../transactionDomain'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'

export type DirectoryClient = {
  id: string; reference: string; name: string; email: string; country: string | null
  registered: string | null; verification: VerificationStatus; live: number | null; demo: number | null
  partner: string | null; source: 'shared' | 'simulated'
  accountReferences: string[]; activeLive: boolean | null
}
export type DirectoryQuery = {
  search?: string; verification?: VerificationStatus | 'pending' | ''; country?: string; account?: '' | 'live' | 'demo'
  partner?: string; activeLive?: boolean; from?: string; to?: string; sort?: 'name' | 'reference' | 'registered' | 'verification'
  direction?: 'asc' | 'desc'; page?: number; size?: number
}
export type DirectoryPage = { items: DirectoryClient[]; total: number; page: number; pages: number }
export type DirectorySummary = { total: number; verified: number; pending: number; activeLive: number }
export type AccountPreview = Pick<TradingAccount, 'id' | 'reference' | 'name' | 'kind' | 'platform' | 'balance' | 'equity' | 'leverage' | 'status' | 'createdAt'> & {
  reserved: Money | null; available: Money | null
}
export type ClientSection = 'accounts' | 'verification' | 'transactions' | 'partner' | 'support' | 'activity'
export type TransactionPreview = Pick<HistoryTransaction, 'id' | 'type' | 'accountReference' | 'amount' | 'status' | 'createdAt' | 'history'>
export type ClientDetailSection =
  | { kind: 'unavailable' }
  | { kind: 'accounts'; items: AccountPreview[] }
  | { kind: 'verification'; status: VerificationStatus; requests: { id: string; submitted: string; status: VerificationStatus; updated: string }[] }
  | { kind: 'transactions'; items: TransactionPreview[]; total: number; nextCursor?: string }
  | { kind: 'partner'; status: string; referrals: number }
  | { kind: 'support'; items: { reference: string; subject: string; status: string; created: string; updated: string }[]; total: number }
  | { kind: 'activity'; items: { label: string; at: string }[] }

// These records describe directory entries only. They have no owner in the shared services.
const names = ['Avery Stone','Blair Morgan','Casey Vale','Dana Rivers','Ellis Rowan','Finley Hart',
  'Gray Parker','Harper West','Indigo Lane','Jamie Reed','Kai Winter','Lane Mercer','Morgan Ash',
  'Noel Brooks','Oakley James','Peyton Lake','Quinn Foster','Reese Bell','Sage Ellis','Taylor Hayes',
  'Uma Clarke','Val Rowan','Wren Blake','Zion Ellis']
const countries = ['United Kingdom', 'United Arab Emirates', 'Canada', 'Australia']
const statuses: VerificationStatus[] = ['approved', 'pending_review', 'not_started', 'additional_information']
const fixtures: DirectoryClient[] = names.map((name, i) => ({
  id: 'sample-client-' + String(i + 1).padStart(3, '0'),
  reference: 'FX2' + String(i + 1).padStart(6, '0'), name,
  email: name.toLowerCase().replace(' ', '.') + '@example.com', country: countries[Math.floor(i / 4) % countries.length],
  registered: '2025-' + String(1 + Math.floor(i / 8)).padStart(2, '0') + '-' + String(i % 8 + 10),
  verification: statuses[i % statuses.length], live: null, demo: null, partner: null, source: 'simulated',
  accountReferences: [], activeLive: null,
}))
const registered = demoProfile('CLIENT')
const pending = (status: VerificationStatus) => status === 'pending_review' || status === 'additional_information' || status === 'in_progress'
export function countActiveClients(rows: Pick<DirectoryClient,'id'|'activeLive'>[]) {
  return new Set(rows.filter(r => r.activeLive === true).map(r => r.id)).size
}

export function createClientDirectory(session: PortalSession, services: PortalServices) {
  function authorize(signal: AbortSignal) {
    signal.throwIfAborted()
    if (!hasPermission(session, 'clients:view')) throw new Error('Client directory access required')
  }
  async function shared(signal: AbortSignal): Promise<DirectoryClient> {
    const [profile, verification, accounts, partner] = await Promise.all([
      services.workspace.profile.get(registered.id, signal), services.verification.current(registered.id, signal),
      services.accounts.list(registered.id, signal), services.partner.read(registered.id, signal),
    ])
    return { id: registered.id, reference: profile.clientId, name: profile.displayName, email: profile.email,
      country: null, registered: null, verification: verification.status,
      live: accounts.items.filter(a => a.kind === 'live').length, demo: accounts.items.filter(a => a.kind === 'demo').length,
      partner: partner.profile.status, source: 'shared', accountReferences: accounts.items.map(a => a.reference),
      activeLive: accounts.items.some(a => a.kind === 'live' && a.status === 'active') }
  }
  async function all(signal: AbortSignal) { authorize(signal); return [await shared(signal), ...fixtures] }
  function filter(rows: DirectoryClient[], q: DirectoryQuery) {
    const term = q.search?.trim().toLowerCase() ?? ''
    return rows.filter(r => (!term || [r.id,r.reference,r.name,r.email,...r.accountReferences].some(v => v.toLowerCase().includes(term))) &&
      (!q.verification || (q.verification === 'pending' ? pending(r.verification) : r.verification === q.verification)) && (!q.country || r.country === q.country) &&
      (!q.partner || r.partner === q.partner) && (!q.account || (r[q.account] ?? 0) > 0) &&
      (!q.activeLive || r.activeLive === true) &&
      (!q.from || !!r.registered && r.registered >= q.from) && (!q.to || !!r.registered && r.registered <= q.to))
  }
  return {
    async list(q: DirectoryQuery, signal: AbortSignal): Promise<DirectoryPage> {
      const rows = filter(await all(signal), q)
      const sort = q.sort ?? 'registered', direction = q.direction === 'asc' ? 1 : -1
      rows.sort((a,b) => direction * (a[sort] ?? '').localeCompare(b[sort] ?? '') || a.id.localeCompare(b.id))
      const size = [10,25,50].includes(q.size ?? 10) ? q.size ?? 10 : 10
      const pages = Math.max(1, Math.ceil(rows.length / size))
      const page = Math.min(pages, Math.max(1, Math.floor(q.page || 1)))
      return { items: rows.slice((page-1)*size, page*size), total: rows.length, page, pages }
    },
    async summary(q: DirectoryQuery, signal: AbortSignal): Promise<DirectorySummary> {
      const rows = filter(await all(signal), q)
      // Active account coverage comes only from the shared account service.
      return { total: rows.length, verified: rows.filter(r => r.verification === 'approved').length,
        pending: rows.filter(r => pending(r.verification)).length, activeLive: countActiveClients(rows) }
    },
    async get(id: string, signal: AbortSignal): Promise<DirectoryClient | null> {
      authorize(signal)
      if (id === registered.id) return shared(signal)
      return fixtures.find(r => r.id === id) ?? null
    },
    async section(id: string, kind: ClientSection, signal: AbortSignal, query: HistoryQuery = {}): Promise<ClientDetailSection> {
      authorize(signal)
      // Resolve the route ID through the directory before calling any owner scoped service.
      if (id !== registered.id) return { kind: 'unavailable' }
      const owner = registered.id
      if (kind === 'accounts') {
        const [accounts, funds] = await Promise.all([services.accounts.list(owner, signal), services.withdrawals.accounts(owner, signal)])
        return { kind, items: accounts.items.map(a => {
          const f = a.kind === 'live' ? funds.find(x => x.account.id === a.id)?.funds : undefined
          return { id:a.id, reference:a.reference, name:a.name, kind:a.kind, platform:a.platform, balance:a.balance, equity:a.equity,
            leverage:a.leverage, status:a.status, createdAt:a.createdAt, reserved:f?.reserved ?? null, available:f?.available ?? null }
        }) }
      }
      if (kind === 'verification') {
        const v = await services.verification.current(owner, signal)
        return { kind, status:v.status, requests:v.requests.map(r => ({ id:r.id, submitted:r.submittedAt,
          status:r.status, updated:r.history.at(-1)?.at ?? r.submittedAt })) }
      }
      if (kind === 'transactions') {
        const p = await services.history.list(owner, { ...query, limit:10 }, signal)
        return { kind, items:p.items.map(({id,type,accountReference,amount,status,createdAt,history}) =>
          ({id,type,accountReference,amount,status,createdAt,history})), total:p.total, nextCursor:p.nextCursor }
      }
      if (kind === 'partner') {
        const p = await services.partner.read(owner, signal)
        return { kind, status:p.profile.status, referrals:p.clients.length }
      }
      if (kind === 'support') {
        const p = await services.workspace.support.list(owner, {}, signal)
        return { kind, total:p.total, items:p.items.map(t => ({ reference:t.reference, subject:t.subject,
          status:t.status, created:t.createdAt, updated:t.updatedAt })) }
      }
      const [security, accounts, history, verification, notices] = await Promise.all([
        services.workspace.security.get(owner, signal), services.accounts.list(owner, signal),
        services.history.list(owner, { limit:10 }, signal), services.verification.current(owner, signal),
        services.workspace.support.notices(owner, signal),
      ])
      return { kind:'activity', items: [
        ...security.activity.filter(a => a.type === 'profile').map(a => ({ label:'Display name updated', at:a.at })),
        ...accounts.items.filter(a => a.createdAt).map(a => ({ label:'Account ' + a.reference + ' created', at:a.createdAt! })),
        ...history.items.map(t => ({ label:t.type + ' · ' + t.status.replaceAll('_',' '), at:t.updatedAt })),
        ...verification.requests.map(r => ({ label:'Verification submitted', at:r.submittedAt })),
        ...notices.map(n => ({ label:n.title, at:n.at })),
      ].sort((a,b) => b.at.localeCompare(a.at)) }
    },
  }
}
