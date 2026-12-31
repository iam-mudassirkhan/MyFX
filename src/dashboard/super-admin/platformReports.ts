import type { Permission, PortalSession } from '../domain'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import { browserMockStorage, readMockRecord, withMockLock, writeMockRecord, type MockStoragePort } from '../mockStorage'
import { boundary, decimal, demoNotice } from '../reports/model'
import type { ExportSnapshot } from '../reports/export'
import { financialRowDate, type createFinancialOversight } from './financialOversight'
import type { createClientDirectory } from './clientDirectory'
import type { createKycManagement } from './kycManagement'
import type { createPartnerManagement } from './partnerManagement'
import type { createPromotionManagement } from './promotionManagement'
import type { ApprovalCenter } from './approvalCenter'

type Resource='financial'|'clients'|'kyc'|'accounts'|'partners'|'promotions'|'approvals'
type Definition={title:string;category:string;resource:Resource;description:string;dated:boolean;filters:readonly string[]}
const def=(title:string,category:string,resource:Resource,description:string,dated=false,filters:readonly string[]=[]):Definition=>
  ({title,category,resource,description,dated,filters})
export const platformReportCatalog={
  deposits:def('Deposit Report','Financial','financial','Source deposit activity and completion status.',true,['client','account','status','currency']),
  withdrawals:def('Withdrawal Report','Financial','financial','Withdrawal activity and payout status.',true,['client','account','status','currency']),
  transactions:def('Transaction Report','Financial','financial','Unified external and internal transaction activity.',true,['client','account','status','type','currency']),
  transfers:def('Internal Transfer Report','Financial','financial','Internal transfers counted once per source record.',true,['client','account','status','currency']),
  'account-statement':def('Account Activity Statement','Financial','financial','Recorded activity for a selected trading account.',true,['client','account','currency']),
  reservations:def('Reservation Overview','Financial','financial','Recorded withdrawal and transfer holds and their states.',false,['client','account','status','currency']),
  reconciliation:def('Reconciliation Summary','Financial','financial','Available source consistency observations.',true,['client','account']),
  clients:def('Client Directory Report','Client','clients','Current client directory and verification states.',false,['client']),
  verification:def('Client Verification Report','Client','kyc','Submitted verification requests and review outcomes.',true,['client','status']),
  accounts:def('Trading Account Report','Client','accounts','Current trading account ownership and status.',false,['client','account','status']),
  commissions:def('IB Commission Report','Partner','partners','Source commission records and lifecycle status.',true,['partner','status','currency']),
  referrals:def('Referral Report','Partner','partners','Recorded fictional partner referrals.',true,['partner']),
  affiliates:def('Affiliate Network Report','Partner','partners','Recorded partner network relationships.',false,['partner']),
  participation:def('Promotion Participation Report','Operational','promotions','Recorded promotion participation and benefit states.',true,['campaign','client','status']),
  campaigns:def('Campaign Performance Report','Operational','promotions','Campaign participation counts and current status.',false,['campaign']),
  approvals:def('Approval Review Report','Operational','approvals','Source requests and simulated review outcomes.',true,['client','status']),
} satisfies Record<string,Definition>
export type PlatformReportType=keyof typeof platformReportCatalog
export const platformTypes=Object.keys(platformReportCatalog) as PlatformReportType[]
export type PlatformQuery={type:PlatformReportType;from:string;to:string;client?:string;account?:string;status?:string;transactionType?:string;currency?:string;partner?:string;campaign?:string}
export type PlatformSnapshot=ExportSnapshot & {type:PlatformReportType;reference:string;filterSummary:string[]}
type Row={cells:string[];date?:string|null;client?:string;account?:string;destination?:string;status?:string;type?:string;currency?:string;partner?:string;campaign?:string}
type Data={columns:string[];rows:Row[]}
type History={id:string;type:PlatformReportType;generated:string;actor:string;from:string;to:string;filters:string[];count:number}
type Store={schema:1;entries:History[]}
const key='foxnance.demo-platform-reports.v1'
export const reportEvent='foxnance:platform-reports-changed'
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
export function reportStatuses(type:PlatformReportType):readonly string[] {
  if(type==='commissions') return ['Pending','Approved','Paid','Rejected']
  if(type==='reservations') return ['held','released','consumed']
  if(type==='verification') return ['not_started','in_progress','pending_review','additional_information','approved','rejected','restricted']
  if(type==='approvals') return ['pending','approved_for_followup','rejected','information_requested']
  if(type==='participation') return ['requested','pending_review','accepted','active','completed','rejected','cancelled','expired']
  if(type==='accounts') return ['active','pending','inactive','restricted']
  if(type==='deposits') return ['pending','processing','completed','failed','rejected','cancelled','expired']
  if(type==='withdrawals') return ['pending_review','information_required','approved','processing','reconciliation_required','completed','rejected','failed','cancelled']
  if(type==='transfers') return ['pending','processing','completed','failed','rejected','cancelled','reconciliation_required']
  return ['completed','pending','pending_review','information_required','approved','processing','reconciliation_required','rejected','failed','cancelled','expired']
}
export function validatePlatformQuery(q:PlatformQuery) {
  if(!q || typeof q!=='object' || Object.keys(q).some(k=>!['type','from','to','client','account','status','transactionType','currency','partner','campaign'].includes(k)))
    throw Error('Unsupported report filter.')
  if(!Object.hasOwn(platformReportCatalog,q.type)) throw Error('Unsupported report type.')
  const d=platformReportCatalog[q.type],start=boundary(q.from),end=boundary(q.to,true)
  if(end<=start || end-start>366*86400000) throw Error('Choose 1–366 UTC days.')
  for(const k of ['client','account','status','transactionType','currency','partner','campaign'] as const) {
    const value=q[k]
    if(value!=null && typeof value!=='string' || value && (!d.filters.includes(k==='transactionType'?'type':k) || !/^[a-zA-Z0-9_-]{1,80}$/.test(value)))
      throw Error('Unsupported or invalid report filter.')
  }
  if(q.currency && q.currency!=='USD') throw Error('Unsupported currency.')
  if(q.status && !reportStatuses(q.type).includes(q.status)) throw Error('Unsupported status.')
  if(q.transactionType && !['deposit','withdrawal','transfer'].includes(q.transactionType)) throw Error('Unsupported transaction type.')
  if(q.type==='account-statement' && !q.account) throw Error('Select an account reference.')
  return {start,end}
}
type Dependencies={financial:ReturnType<typeof createFinancialOversight>;directory:ReturnType<typeof createClientDirectory>;
  kyc:ReturnType<typeof createKycManagement>;partners:ReturnType<typeof createPartnerManagement>;
  promotions:ReturnType<typeof createPromotionManagement>;approvals:ApprovalCenter}
const required:Record<Resource,Permission[]>={financial:['financial-oversight:history:view'],clients:['clients:view'],
  kyc:['kyc:view','kyc:history:view'],accounts:['trading-accounts:view'],partners:['partners:view'],
  promotions:['promotions:view','promotions:participations:view'],approvals:['approvals:view']}
export function createPlatformReports(session:PortalSession,deps:Dependencies,storage:()=>MockStoragePort|null=browserMockStorage) {
  const snapshots=new Map<string,PlatformSnapshot>()
  function auth(p:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(session.user.id!==demoProfile('SUPER_ADMIN').id || !hasPermission(session,p)) throw Error('Platform reporting access required.')
  }
  function access(type:PlatformReportType,signal:AbortSignal) {
    auth('reports:view',signal)
    if(!Object.hasOwn(platformReportCatalog,type)) throw Error('Unsupported report type.')
    required[platformReportCatalog[type].resource].forEach(p=>auth(p,signal))
  }
  function read():Store {
    const {raw}=readMockRecord(storage,key)
    const s:Store=raw?JSON.parse(raw):{schema:1,entries:[]}
    if(s.schema!==1 || !Array.isArray(s.entries) || s.entries.length>100 ||
      s.entries.some(e=>!e || !uuid.test(e.id) || !Object.hasOwn(platformReportCatalog,e.type) ||
        e.actor!==session.user.id || !Number.isFinite(Date.parse(e.generated)) || !Number.isSafeInteger(e.count) || e.count<0 ||
        !Array.isArray(e.filters) || e.filters.some(f=>typeof f!=='string' || f.length>80)) ||
      new Set(s.entries.map(e=>e.id)).size!==s.entries.length) throw Error('Report history is unavailable.')
    return s
  }
  async function clients(signal:AbortSignal) {
    const first=await deps.directory.list({size:50},signal),all=[...first.items]
    for(let page=2;page<=first.pages;page++) all.push(...(await deps.directory.list({size:50,page},signal)).items)
    return all
  }
  async function data(type:PlatformReportType,signal:AbortSignal):Promise<Data> {
    const resource=platformReportCatalog[type].resource
    if(resource==='financial') {
      const all=await deps.financial.reportRows(signal)
      const columns=['Reference','Client','Account','Environment','Type',type==='reservations'?'Reservation amount':'Requested amount',
        'Currency','Status','Date UTC','Observation','Destination account']
      return {columns,rows:all.filter(r=>type==='deposits'?r.type==='deposit':type==='withdrawals'?r.type==='withdrawal':
        type==='transfers'?r.type==='transfer':type==='reservations'?!!r.reservation:type==='reconciliation'?r.observations.length>0:true)
        .map(r=>({cells:[r.id,r.clientReference,r.accountReference,r.environment,r.type,decimal((type==='reservations'?
          r.reservation!.amount:r.requested).minor),'USD',type==='reservations'?r.reservation!.state:r.status,
          r.status==='completed'?(r.completedAt??'Unavailable'):financialRowDate(r),r.observations.join('; '),r.destinationReference??''],
          date:r.status==='completed'?r.completedAt: r.createdAt,client:r.clientReference,
          account:r.accountReference,destination:r.destinationReference??undefined,status:type==='reservations'?r.reservation!.state:r.status,type:r.type,currency:'USD'}))}
    }
    if(resource==='clients' || resource==='accounts') {
      const all=await clients(signal)
      if(resource==='clients') return {columns:['Client','Registered UTC','Verification','Live accounts','Demo accounts','Source'],
        rows:all.map(c=>({cells:[c.reference,c.registered??'Unavailable',c.verification,
          c.live===null?'Unavailable':String(c.live),c.demo===null?'Unavailable':String(c.demo),c.source],client:c.reference}))}
      const sections=await Promise.all(all.filter(c=>c.source==='shared').map(async c=>({c,s:await deps.directory.section(c.id,'accounts',signal)})))
      return {columns:['Account','Client','Environment','Type','Status','Currency'],rows:sections.flatMap(({c,s})=>s.kind==='accounts'?
        s.items.map(a=>({cells:[a.reference,c.reference,a.kind,a.name,a.status,a.balance.currency],client:c.reference,
          account:a.reference,status:a.status})):[])}
    }
    if(resource==='kyc') {
      const first=await deps.kyc.listVerificationRequests({size:50},signal),all=[...first.items]
      for(let page=2;page<=first.pages;page++) all.push(...(await deps.kyc.listVerificationRequests({size:50,page},signal)).items)
      return {columns:['Request','Client','Source status','Submitted UTC','Review outcome'],
        rows:all.map(r=>({cells:[r.id,r.clientReference,r.status,r.submittedAt,r.reviewStatus??'Unavailable'],
          date:r.submittedAt,client:r.clientReference,status:r.status}))}
    }
    if(resource==='partners') {
      const p=await deps.partners.list({size:50},signal),rows:Row[]=[]
      for(const partner of p.items) {
        const id=partner.id
        if(type==='commissions') {
          const first=await deps.partners.commissions(id,{size:50},signal)
          if(!first) continue
          const all=[...first.items]
          for(let page=2;page<=first.pages;page++) all.push(...(await deps.partners.commissions(id,{size:50,page},signal))?.items??[])
          for(const r of all) rows.push({cells:[r.id,id,r.event,r.category,decimal(r.amount.minor),r.amount.currency,r.status,r.date],
            date:r.date,partner:id,status:r.status,currency:r.amount.currency})
        } else if(type==='referrals') {
          const first=await deps.partners.referrals(id,{size:50},signal)
          if(!first) continue
          const all=[...first.items]
          for(let page=2;page<=first.pages;page++) all.push(...(await deps.partners.referrals(id,{size:50,page},signal))?.items??[])
          for(const r of all) rows.push({cells:[r.id,id,r.campaign,r.date,String(r.verified),String(r.funded),String(r.active)],date:r.date,partner:id})
        } else {
          const first=await deps.partners.network(id,{size:50},signal)
          if(!first) continue
          const all=[...first.items]
          for(let page=2;page<=first.pages;page++) all.push(...(await deps.partners.network(id,{size:50,page},signal))?.items??[])
          for(const r of all) rows.push({cells:[r.id,id,r.status,r.date,String(r.referrals)],partner:id})
        }
      }
      return {columns:type==='commissions'?['Commission','Partner','Event','Category','Amount','Currency','Status','Date']:
        type==='referrals'?['Referral','Partner','Campaign','Date','Verified sample','Funded sample','Active sample']:
          ['Affiliate','Partner','Status','Joined','Referral count'],rows}
    }
    if(resource==='promotions') {
      const first=await deps.promotions.list({size:50},signal),all=[...first.items]
      for(let page=2;page<=first.pages;page++) all.push(...(await deps.promotions.list({size:50,page},signal)).items)
      if(type==='campaigns') return {columns:['Campaign','Status','Participation count','Terms version'],
        rows:all.map(c=>({cells:[c.id,c.effective,c.count==null?'Unavailable':String(c.count),c.terms.version],campaign:c.id}))}
      const groups=await Promise.all(all.map(async c=>({c,rows:await deps.promotions.participation(c.id,signal)})))
      return {columns:['Participation','Campaign','Client','Status','Accepted UTC','Terms version','Benefit status'],
        rows:groups.flatMap(({c,rows})=>rows.map(r=>({cells:[r.id,c.id,r.client,r.status,r.acceptedAt,r.termsVersion,r.benefit?.status??'Unavailable'],
          date:r.acceptedAt,client:r.client,campaign:c.id,status:r.status})))}
    }
    const first=await deps.approvals.list({size:50},signal),all=[...first.items]
    for(let page=2;page<=first.pages;page++) all.push(...(await deps.approvals.list({size:50,page},signal)).items)
    return {columns:['Request','Client','Kind','Source status','Review outcome','Submitted UTC'],
      rows:all.map(r=>({cells:[r.sourceReference,r.clientReference,r.kind,r.sourceStatus,r.reviewStatus,r.submittedAt],
        date:r.submittedAt,client:r.clientReference,status:r.reviewStatus}))}
  }
  function exportAccess(type:PlatformReportType,signal:AbortSignal) {
    access(type,signal)
    auth('reports:export',signal)
    if(platformReportCatalog[type].resource==='financial') auth('financial-oversight:export',signal)
    if(type==='clients') auth('clients:export',signal)
  }
  return {
    async dashboard(from:string,to:string,signal:AbortSignal) {
      auth('reports:view',signal)
      for(const t of ['clients','accounts','approvals','transactions'] as const) access(t,signal)
      validatePlatformQuery({type:'transactions',from,to})
      const [people,accounts,approval,financial,history,verification]=await Promise.all([
        clients(signal),data('accounts',signal),deps.approvals.list({size:50},signal),
        deps.financial.summary({from,to},signal),hasPermission(session,'reports:history:view')?Promise.resolve(read().entries.length):Promise.resolve(null),
        hasPermission(session,'kyc:view')?deps.kyc.getVerificationSummary({},signal):Promise.resolve(null)])
      return {registered:people.filter(c=>c.source==='shared').length,
        activeLive:accounts.rows.filter(r=>r.cells[2]==='live' && r.status==='active').length,
        environments:['live','demo'].map(kind=>({label:kind,count:accounts.rows.filter(r=>r.cells[2]===kind).length})),
        verification, pending:approval.summary.pending,generated:history,financial}
    },
    async generate(q:PlatformQuery,operationId:string,signal:AbortSignal):Promise<PlatformSnapshot> {
      auth('reports:generate',signal)
      access(q.type,signal)
      const {start,end}=validatePlatformQuery(q)
      if(!uuid.test(operationId)) throw Error('Invalid operation reference.')
      if(q.client || q.account) {
        const all=await clients(signal)
        if(q.client && !all.some(c=>c.reference===q.client)) throw Error('Client reference unavailable.')
        if(q.account) {
          access('accounts',signal)
          const accounts=await data('accounts',signal)
          if(!accounts.rows.some(r=>r.account===q.account && (!q.client || r.client===q.client))) throw Error('Account reference unavailable.')
        }
      }
      if(q.partner) {
        const p=await deps.partners.detail(q.partner,signal)
        if(!p) throw Error('Partner reference unavailable.')
      }
      if(q.campaign && !await deps.promotions.detail(q.campaign,signal)) throw Error('Campaign reference unavailable.')
      const d=await data(q.type,signal),definition=platformReportCatalog[q.type]
      const matches=d.rows.filter(r=>(!definition.dated || !!r.date && Date.parse(r.date)>=start && Date.parse(r.date)<end) &&
        (!q.client || r.client===q.client) && (!q.account || r.account===q.account || r.destination===q.account) && (!q.status || r.status===q.status) &&
        (!q.transactionType || r.type===q.transactionType) && (!q.currency || r.currency===q.currency) &&
        (!q.partner || r.partner===q.partner) && (!q.campaign || r.campaign===q.campaign))
      const filterSummary=Object.entries(q).filter(([k,v])=>!['type','from','to'].includes(k) && !!v)
        .map(([k,v])=>k+': '+v)
      const generated=new Date().toISOString(),reference='FXR-'+operationId
      const snapshot:PlatformSnapshot={type:q.type,title:definition.title,reference,filterSummary,
        scope:definition.dated?'Selected UTC period':'Current source snapshot',from:q.from,to:q.to,generated,
        currency:'USD',notice:demoNotice,summary:[{label:'Records',value:String(matches.length)}],
        columns:d.columns,rows:matches.map(r=>r.cells)}
      await withMockLock(key,()=>{
        auth('reports:generate',signal)
        const {port}=readMockRecord(storage,key),store=read()
        if(store.entries.some(e=>e.id===operationId)) throw Error('This report was already generated.')
        // Persist only filter names. Reference values and report rows stay in memory.
        const filters=filterSummary.map(f=>f.split(':')[0])
        const entry:History={id:operationId,type:q.type,generated,actor:session.user.id,from:q.from,to:q.to,filters,count:matches.length}
        writeMockRecord(port,key,{schema:1,entries:[entry,...store.entries].slice(0,100)} satisfies Store)
      })
      snapshots.set(reference,structuredClone(snapshot))
      if(snapshots.size>10) snapshots.delete(snapshots.keys().next().value!)
      if(typeof window!=='undefined') window.dispatchEvent(new Event(reportEvent))
      return structuredClone(snapshot)
    },
    async snapshot(reference:string,signal:AbortSignal) {
      auth('reports:view',signal)
      const s=snapshots.get(reference)
      if(!s) return null
      access(s.type,signal)
      return structuredClone(s)
    },
    async exportSnapshot(reference:string,signal:AbortSignal) {
      auth('reports:export',signal)
      const s=snapshots.get(reference)
      if(!s) throw Error('Snapshot unavailable. Generate a new report.')
      exportAccess(s.type,signal)
      return structuredClone(s)
    },
    async history(signal:AbortSignal) {
      auth('reports:history:view',signal)
      return read().entries.filter(e=>required[platformReportCatalog[e.type].resource].every(p=>hasPermission(session,p)))
    },
    canGenerate(type:PlatformReportType) {
      try { auth('reports:generate',new AbortController().signal);access(type,new AbortController().signal);return true } catch {return false}
    },
    canExport(type:PlatformReportType) {
      try {exportAccess(type,new AbortController().signal);return true} catch {return false}
    },
  }
}
