import { demoProfile } from '../demoProfile'
import type { PortalServices, PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { safeAdd } from '../depositConfig'
import { roleLabels, type Role } from '../routes'
import type { HistoryTransaction } from '../transactionDomain'
import { simulatedAnalytics } from './analytics'
import { previewPolicy } from './policy'
import type { DirectoryEntry, PlatformService, Result } from './domain'
import { createClientDirectory } from './clientDirectory'
import { approvalPath, createApprovalCenter } from './approvalCenter'
import { createFinancialOversight } from './financialOversight'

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
  const center = createApprovalCenter(session,services,directory)
  const financial = createFinancialOversight(session,services,directory,center)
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
    const [accounts, entries] = await Promise.all([
      services.withdrawals.accounts(owner,signal), history(signal),
    ])
    const approvals: Result[] = []
    let approvalSummary: Awaited<ReturnType<typeof center.list>>['summary'] | null=null
    if(hasPermission(session,'approvals:view') && hasPermission(session,'clients:view')) {
      let page=1,pages:number
      do {
        const result=await center.list({status:'pending',page,size:50},signal)
        approvalSummary=result.summary;pages=result.pages
        approvals.push(...result.items.map(i=>({id:i.id,label:i.kind+' · '+i.sourceReference,
          detail:i.clientReference,module:'approvals' as const,href:approvalPath(i.id)})))
        page++
      } while(page<=pages)
    }
    return { accounts, entries, approvals, approvalSummary }
  }
  return {
    async overview(period,signal) {
      const fundingAvailable=hasPermission(session,'financial-oversight:view')
      const empty={value:{minor:0,currency:'USD' as const},change:null}
      const [{ accounts, entries, approvals, approvalSummary }, clients, funding] = await Promise.all([
        snapshot(signal), directory.list({size:50},signal),
        fundingAvailable?financial.fundingComparison(period,signal):Promise.resolve({deposits:empty,withdrawals:empty})])
      const live = accounts.filter(a => a.account.kind === 'live')
      return {
        clients: clients.total,
        active: live.filter(a => a.account.status === 'active').length,
        ...funding, fundingAvailable, ...simulatedAnalytics(period),
        users: { items:[...clients.items].sort((a,b) => (b.registered ?? '').localeCompare(a.registered ?? '') || a.id.localeCompare(b.id)).slice(0,5)
          .map(c => ({id:c.reference,name:c.name,type:'Client',joined:c.registered,status:c.source === 'simulated' ? 'Sample' : 'Registered',href:'/super-admin/users/'+c.id})) },
        recent: { items:entries.slice(0,5).map(({id,type,amount,createdAt,status}) =>
          ({id,type,amount,createdAt,status,user:client.clientReference!})) },
        reserved: { currency:'USD', minor: live.reduce((sum,a) => {
          if (a.funds.reserved.currency !== 'USD') throw new Error('Unsupported currency')
          return safeAdd(sum,a.funds.reserved.minor)
        },0) },
        approvals, approvalSummary, policy:previewPolicy,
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
          ...(hasPermission(session,'financial-oversight:view') && hasPermission(session,'financial-oversight:history:view')
            ? entries.map(t => ({id:t.id,label:t.type + ' · ' + t.id,detail:t.status.replaceAll('_',' '),module:'transactions' as const,
              href:'/super-admin/financial-oversight/'+encodeURIComponent(t.id)})) : []),
        ...approvals,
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
      const [events, snapshotResult] = await Promise.all([services.dashboard.notifications(owner,signal), snapshot(signal)])
      const linked=new Set<string>()
      const items: Result[] = events.items.filter(n => !n.read && !n.id.startsWith('notice-')).map(n => {
        const match=snapshotResult.approvals.find(a=>n.id.startsWith(a.id.slice(a.id.indexOf('~')+1)))
        if(match) linked.add(match.id)
        return {id:n.id,label:n.title,detail:client.clientReference!,module:match?'approvals':n.id.startsWith('kyc-')?'kyc':'transactions',
          ...(match?{href:match.href}:{})}
      })
      items.push(...snapshotResult.approvals.filter(a=>!linked.has(a.id)).map(a=>({...a,label:'Request awaiting review'})))
      return {items}
    },
  }
}
