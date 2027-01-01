import { demoProfile } from '../demoProfile'
import type { PortalServices, PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { safeAdd } from '../depositConfig'
import { simulatedAnalytics } from './analytics'
import { previewPolicy } from './policy'
import type { PlatformService, Result } from './domain'
import { createClientDirectory } from './clientDirectory'
import { approvalPath, createApprovalCenter } from './approvalCenter'
import { createFinancialOversight } from './financialOversight'
import { createAdministratorManagement, templateLabel } from './administratorManagement'
import { createSalesRoster } from './salesRoster'

const client = demoProfile('CLIENT')
const owner = client.id

export function createPlatformService(session: PortalSession, services: PortalServices): PlatformService {
  const directory = createClientDirectory(session, services)
  const center = createApprovalCenter(session,services,directory)
  const financial = createFinancialOversight(session,services,directory,center)
  function authorize(signal: AbortSignal) {
    signal.throwIfAborted()
    if (!hasPermission(session,'platform:view')) throw new Error('Platform access required')
  }
  const allowed = (permission: Parameters<typeof hasPermission>[1]) => hasPermission(session, permission)
  const canApproveKind = (kind: 'kyc'|'deposit'|'withdrawal'|'account') =>
    allowed('approvals:view') && (kind==='kyc' ? allowed('kyc:view') : kind==='deposit' ? allowed('deposits:view') :
      kind==='withdrawal' ? allowed('withdrawals:view') : allowed('trading-accounts:view'))
  const canReadFunding = () => allowed('financial-oversight:view') && allowed('financial-oversight:history:view')
  async function sharedOwners(signal: AbortSignal) {
    if (!allowed('clients:view')) return []
    const owners = []
    let page=1, pages:number
    do {
      const result=await directory.list({page,size:50},signal)
      owners.push(...result.items.filter(c=>c.source==='shared'))
      pages=result.pages; page++
    } while(page<=pages)
    return owners
  }
  return {
    async overview(period,signal) {
      authorize(signal)
      const fundingAvailable=allowed('financial-oversight:view')
      const empty={value:{minor:0,currency:'USD' as const},change:null}
      const [clients, accounts, funds, entries, funding] = await Promise.all([
        allowed('clients:view') ? directory.list({size:50},signal) : Promise.resolve(null),
        allowed('trading-accounts:view') ? services.accounts.list(owner,signal) : Promise.resolve(null),
        fundingAvailable ? services.withdrawals.accounts(owner,signal) : Promise.resolve(null),
        canReadFunding() ? services.history.list(owner,{limit:5},signal) : Promise.resolve(null),
        fundingAvailable ? financial.fundingComparison(period,signal) : Promise.resolve({deposits:empty,withdrawals:empty}),
      ])
      const approvals:Result[]=[]
      let approvalSummary: Awaited<ReturnType<typeof center.list>>['summary'] | null=null
      if(allowed('approvals:view') && allowed('clients:view')) {
        const fullScope=(['kyc','deposit','withdrawal','account'] as const).every(canApproveKind)
        let page=1,pages:number
        do {
          const result=await center.list({status:'pending',page,size:50},signal)
          if(fullScope) approvalSummary=result.summary
          approvals.push(...result.items.filter(i=>canApproveKind(i.kind)).map(i=>({id:i.id,label:i.kind+' · '+i.sourceReference,
            detail:i.clientReference,module:'approvals' as const,href:approvalPath(i.id)})))
          pages=result.pages; page++
        } while(page<=pages)
      }
      const live = accounts?.items.filter(a => a.kind === 'live')
      return {
        clients: clients?.total ?? null,
        active: live?.filter(a => a.status === 'active').length ?? null,
        ...funding, fundingAvailable, ...simulatedAnalytics(period),
        users: { items:[...(clients?.items ?? [])].sort((a,b) => (b.registered ?? '').localeCompare(a.registered ?? '') || a.id.localeCompare(b.id)).slice(0,5)
          .map(c => ({id:c.reference,name:c.name,type:'Client',joined:c.registered,status:c.source === 'simulated' ? 'Sample' : 'Registered',href:'/super-admin/users/'+encodeURIComponent(c.id)})) },
        recent: { items:(entries?.items ?? []).map(({id,type,amount,createdAt,status}) =>
          ({id,type,amount,createdAt,status,user:client.clientReference!})) },
        reserved: funds ? { currency:'USD' as const, minor: funds.filter(a=>a.account.kind==='live').reduce((sum,a) => {
          if (a.funds.reserved.currency !== 'USD') throw new Error('Unsupported currency')
          return safeAdd(sum,a.funds.reserved.minor)
        },0) } : null,
        approvals, approvalSummary, policy:previewPolicy,
        health: ['Platform Status','Trading Engine','Payment Gateway','KYC Service','Database']
          .map(label => ({label,status:'Operational' as const})), uptime:'99.98%',
      }
    },
    async search(query,signal) {
      authorize(signal)
      const term=query.toLowerCase().trim()
      if(!term) return {items:[]}
      const results:Result[]=[]
      if(allowed('clients:view')) {
        const clients=await directory.list({search:term,size:10},signal)
        results.push(...clients.items.map(c=>({id:c.id,label:c.name,detail:c.reference+' · Client',
          module:'users' as const,href:'/super-admin/users/'+encodeURIComponent(c.id)})))
      }
      if(allowed('trading-accounts:view') || canReadFunding()) {
        for(const c of await sharedOwners(signal)) {
          const accounts=await services.accounts.list(c.id,signal)
          const owned=accounts.items
          const ids=new Set(owned.map(a=>a.id))
          if(allowed('trading-accounts:view')) {
            results.push(...owned.filter(a=>[a.id,a.reference,a.name,a.kind,a.status].some(v=>v.toLowerCase().includes(term)))
              .map(a=>({id:a.id,label:a.reference,detail:[a.name,a.kind,a.status].join(' · '),module:'accounts' as const,
                href:'/super-admin/trading-accounts/'+encodeURIComponent(a.id)})))
          }
          if(canReadFunding()) {
            const page=await services.history.list(c.id,{search:term,limit:10},signal)
            results.push(...page.items.filter(t=>ids.has(t.accountId) && (!t.destinationId || ids.has(t.destinationId)))
              .map(t=>({id:t.id,label:t.type+' · '+t.id,detail:t.status.replaceAll('_',' '),module:'transactions' as const,
                href:'/super-admin/financial-oversight/'+encodeURIComponent(t.id)})))
          }
        }
      }
      if(allowed('approvals:view') && allowed('clients:view')) {
        const page=await center.list({search:term,status:'pending',size:10},signal)
        results.push(...page.items.filter(i=>canApproveKind(i.kind)).map(i=>({id:i.id,label:i.kind+' · '+i.sourceReference,
          detail:i.clientReference,module:'approvals' as const,href:approvalPath(i.id)})))
      }
      if(allowed('admins:view')) {
        const admins=await createAdministratorManagement(session).list({search:term,size:10},signal)
        results.push(...admins.items.map(a=>({id:a.id,label:a.name,detail:templateLabel(a.template),module:'admins' as const,
          href:'/super-admin/admins/'+encodeURIComponent(a.id)})))
      }
      if(allowed('sales-team:view')) {
        const sales=await createSalesRoster(session).list(signal)
        results.push(...sales.filter(a=>[a.id,a.reference,a.name,a.email].some(v=>v.toLowerCase().includes(term)))
          .map(a=>({id:a.id,label:a.name,detail:a.reference,module:'sales' as const,href:'/super-admin/sales/'+encodeURIComponent(a.id)})))
      }
      const seen=new Set<string>()
      return {items:results.filter(r=>{const key=r.module+':'+r.id;if(seen.has(key)) return false;seen.add(key);return true}).slice(0,10)}
    },
  }
}
