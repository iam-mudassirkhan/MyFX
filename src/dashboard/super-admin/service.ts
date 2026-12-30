import { demoProfile } from '../demoProfile'
import type { PortalServices, PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { safeAdd } from '../depositConfig'
import { money } from '../format'
import { roleLabels, type Role } from '../routes'
import type { HistoryTransaction } from '../transactionDomain'
import { funding, simulatedAnalytics } from './analytics'
import { previewPolicy } from './policy'
import type { DirectoryEntry, PlatformService, Result } from './domain'
import { createClientDirectory } from './clientDirectory'

const client = demoProfile('CLIENT')
const owner = client.id
// Directory dates and staff references are display fixtures for the existing demo profiles.
const joined: Record<Role,string> = { CLIENT:'2025-01-10', ADMIN:'2025-01-08', SALES_AGENT:'2025-01-09', SUPER_ADMIN:'2025-01-01' }
const users: DirectoryEntry[] = (Object.keys(joined) as Role[]).map(role => {
  const p = demoProfile(role)
  return { id: p.clientReference ?? p.initials + '-' + role.slice(0,3), name:p.name, type:roleLabels[role], joined:joined[role] }
}).sort((a,b) => (b.joined ?? '').localeCompare(a.joined ?? ''))

export function createPlatformService(session: PortalSession, services: PortalServices): PlatformService {
  const directory = createClientDirectory(session, services)
  function authorize(signal: AbortSignal) {
    signal.throwIfAborted()
    if (!hasPermission(session,'platform:view')) throw new Error('Platform access required')
  }
  async function history(signal: AbortSignal) {
    const items: HistoryTransaction[] = []
    let cursor: string | undefined
    do {
      const page = await services.history.list(owner,{ limit:100, cursor },signal)
      items.push(...page.items)
      cursor = page.nextCursor
    } while (cursor)
    return items
  }
  async function snapshot(signal: AbortSignal) {
    authorize(signal)
    const [accounts, entries, kyc] = await Promise.all([
      services.withdrawals.accounts(owner,signal), history(signal), services.verification.current(owner,signal),
    ])
    const approvals: Result[] = []
    for (const {account} of accounts) if (account.kind === 'live' && account.status === 'pending')
      approvals.push({ id:account.id, label:account.reference, detail:'Account provisioning pending', module:'accounts' })
    const request = kyc.requests.at(-1)
    if (kyc.status === 'pending_review' && request)
      approvals.push({ id:request.id, label:'KYC verification', detail:'Pending review', module:'kyc' })
    for (const t of entries) if (t.type === 'withdrawal' && t.status === 'pending_review')
      approvals.push({ id:t.id, label:'Withdrawal · ' + money(t.requested), detail:'Pending review', module:'withdrawals' })
    return { accounts, entries, approvals }
  }
  return {
    async overview(period,signal) {
      const [{ accounts, entries, approvals }, clients] = await Promise.all([snapshot(signal), directory.list({size:50},signal)])
      const live = accounts.filter(a => a.account.kind === 'live')
      return {
        clients: clients.total,
        active: live.filter(a => a.account.status === 'active').length,
        ...funding(entries,period), ...simulatedAnalytics(period),
        users: { items:[...clients.items].sort((a,b) => (b.registered ?? '').localeCompare(a.registered ?? '') || a.id.localeCompare(b.id)).slice(0,5)
          .map(c => ({id:c.reference,name:c.name,type:'Client',joined:c.registered,status:c.source === 'simulated' ? 'Sample' : 'Registered',href:'/super-admin/users/'+c.id})) },
        recent: { items:entries.slice(0,5).map(({id,type,amount,createdAt,status}) =>
          ({id,type,amount,createdAt,status,user:client.clientReference!})) },
        reserved: { currency:'USD', minor: live.reduce((sum,a) => {
          if (a.funds.reserved.currency !== 'USD') throw new Error('Unsupported currency')
          return safeAdd(sum,a.funds.reserved.minor)
        },0) },
        approvals, policy:previewPolicy,
        health: ['Platform Status','Trading Engine','Payment Gateway','KYC Service','Database']
          .map(label => ({label,status:'Operational' as const})), uptime:'99.98%',
      }
    },
    async search(query,signal) {
      authorize(signal)
      const term = query.toLowerCase().trim()
      if (!term) return {items:[]}
      const [{ accounts, entries, approvals }, clients] = await Promise.all([snapshot(signal), directory.list({search:term,size:10},signal)])
      const results: Result[] = [
        ...clients.items.map(c => ({id:c.id,label:c.name,detail:c.reference+' · Client',module:'users' as const,href:'/super-admin/users/'+c.id})),
        ...users.filter(u => u.type !== roleLabels.CLIENT).map(u => ({ id:u.id, label:u.name, detail:u.type, module:'users' as const,
          href:u.type === roleLabels.SALES_AGENT ? '/super-admin/sales' : u.type === roleLabels.SUPER_ADMIN ? '/super-admin/dashboard' : '/super-admin/admins' })),
        ...accounts.map(({account:a}) => ({id:a.id,label:a.reference,detail:[a.name,a.kind,a.status].join(' · '),module:'accounts' as const})),
        ...entries.map(t => ({id:t.id,label:t.type + ' · ' + t.id,detail:t.status.replaceAll('_',' '),module:'transactions' as const})),
        ...approvals.filter(a => a.module === 'kyc'),
      ]
      const clientIds = new Set(clients.items.map(c => c.id))
      const seen = new Set<string>()
      return {items:results.filter(r => {
        const key = r.module + ':' + r.id
        if (seen.has(key) || !(r.module === 'users' && clientIds.has(r.id) || [r.id,r.label,r.detail].join(' ').toLowerCase().includes(term))) return false
        seen.add(key)
        return true
      }).slice(0,10)}
    },
    async notifications(signal) {
      authorize(signal)
      const [events, accounts] = await Promise.all([services.dashboard.notifications(owner,signal), services.accounts.list(owner,signal)])
      const items: Result[] = events.items.filter(n => !n.read && !n.id.startsWith('notice-')).map(n =>
        ({id:n.id, label:n.title, detail:client.clientReference!, module:n.id.startsWith('kyc-') ? 'kyc' : 'transactions'}))
      for (const a of accounts.items) if (a.status === 'pending')
        items.push({id:a.id,label:'Account awaiting provisioning',detail:a.reference,module:'accounts'})
      return {items}
    },
  }
}
