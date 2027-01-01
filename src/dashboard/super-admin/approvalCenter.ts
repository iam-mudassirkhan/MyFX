import type { PortalServices, PortalSession, Permission, Money } from '../domain'
import type { VerificationStep } from '../kycDomain'
import { steps } from '../kycConfig'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import { browserMockStorage, readMockRecord, writeMockRecord, withMockLock, type MockStoragePort } from '../mockStorage'
import { reservationFor } from '../withdrawalConfig'
import type { createClientDirectory } from './clientDirectory'
import { approvalRuleCatalog, defaultRules, ruleDefinition, validRule, type RuleConfig, type RuleId } from './approvalRules'

export const approvalStoreKey='foxnance.demo-approvals.v1'
export const approvalEvent='foxnance:approvals-changed'
let localWrites:Promise<unknown>=Promise.resolve()
function withApprovalLock<T>(work:()=>T|Promise<T>):Promise<T> {
  const result=localWrites.then(async()=>await withMockLock(approvalStoreKey,work))
  localWrites=result.catch(()=>{})
  return result
}
export type ApprovalKind='withdrawal'|'kyc'|'account'|'deposit'
export type ReviewStatus='pending'|'approved_for_followup'|'rejected'|'information_requested'
export type ApprovalItem={
  id:string;kind:ApprovalKind;sourceReference:string;clientId:string;clientReference:string;submittedAt:string
  sourceStatus:string;reviewStatus:ReviewStatus;revision:string;amount:Money|null;reservation:'held'|'released'|'consumed'|null
  reservationAmount:Money|null
  safeDetail:string;version:number
}
export type ReviewEvent={id:string;requestId:string;sourceReference:string;kind:ApprovalKind;actor:string;at:string
  previous:'pending';next:Exclude<ReviewStatus,'pending'>;reason:string;version:number;affectedStep?:VerificationStep}
export type RuleEvent={id:string;ruleId:RuleId;actor:string;at:string;previous:RuleConfig;next:RuleConfig;reason:string;version:number}
type Store={schema:1;decisions:ReviewEvent[];rules:RuleConfig[];ruleHistory:RuleEvent[]}
export type DecisionInput={operationId:string;requestId:string;expectedVersion:number;sourceRevision:string
  outcome:Exclude<ReviewStatus,'pending'>;reason:string;affectedStep?:VerificationStep}
export type RuleInput={operationId:string;id:RuleId;expectedVersion:number;required:boolean;approver:string;reason:string}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const kinds:ApprovalKind[]=['withdrawal','kyc','account','deposit']
const reasonValid=(v:unknown,min=3)=>typeof v==='string' && v.trim().length>=min && v.trim().length<=500 &&
  !Array.from(v).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))
const dateValid=(v:unknown)=>typeof v==='string' && Number.isFinite(Date.parse(v))
function requestKey(kind:ApprovalKind,reference:string) {return kind+'~'+reference}
export function approvalPath(id:string) {return '/super-admin/approvals/'+encodeURIComponent(id)}
function validReference(kind:ApprovalKind,ref:string) {
  const prefix={withdrawal:'wd-',kyc:'kyc-',account:'request-',deposit:'dep-'}[kind]
  return typeof ref==='string' && ref.startsWith(prefix) && uuid.test(ref.slice(prefix.length))
}
export function createApprovalCenter(session:PortalSession,services:PortalServices,
  directory:ReturnType<typeof createClientDirectory>,storage:()=>MockStoragePort|null=browserMockStorage,
  notify=()=>{if(typeof window!=='undefined') window.dispatchEvent(new Event(approvalEvent))}) {
  function auth(permission:Permission,signal:AbortSignal) {
    signal.throwIfAborted()
    if(!hasPermission(session,permission) || session.user.id!==demoProfile('SUPER_ADMIN').id)
      throw new Error('Approval Center access required.')
  }
  const canReadKind=(kind:ApprovalKind)=>hasPermission(session,kind==='kyc'?'kyc:view':
    kind==='deposit'?'deposits:view':kind==='withdrawal'?'withdrawals:view':'trading-accounts:view')
  const canReadHistory=(kind:ApprovalKind)=>hasPermission(session,kind==='kyc'?'kyc:history:view':
    kind==='deposit'?'deposits:history:view':kind==='withdrawal'?'withdrawals:history:view':'trading-accounts:history:view')
  function read():Store {
    const raw=readMockRecord(storage,approvalStoreKey).raw
    if(raw===null) return {schema:1,decisions:[],rules:defaultRules(),ruleHistory:[]}
    try {
      const s=JSON.parse(raw) as Store
      // Existing v1 stores predate the protected deposit rule. Add its immutable default on read.
      if(s && Array.isArray(s.rules) && s.rules.length===approvalRuleCatalog.length-1 &&
        !s.rules.some(r=>r.id==='deposit-review') && !s.ruleHistory?.some(e=>e.ruleId==='deposit-review'))
        s.rules.push(defaultRules().find(r=>r.id==='deposit-review')!)
      if(!s || s.schema!==1 || !Array.isArray(s.decisions) || !Array.isArray(s.rules) ||
        !Array.isArray(s.ruleHistory) || s.rules.length!==approvalRuleCatalog.length ||
        s.rules.some(r=>!validRule(r)) || new Set(s.rules.map(r=>r.id)).size!==s.rules.length ||
        s.decisions.some(e=>!e || !uuid.test(e.id) || !kinds.includes(e.kind) || !validReference(e.kind,e.sourceReference) ||
          e.requestId!==requestKey(e.kind,e.sourceReference) || e.actor!==demoProfile('SUPER_ADMIN').id ||
          !dateValid(e.at) || e.previous!=='pending' || !['approved_for_followup','rejected','information_requested'].includes(e.next) ||
          (e.next==='information_requested' ? e.kind!=='kyc' || !steps.includes(e.affectedStep!) : e.affectedStep!==undefined) ||
          e.version!==1 || !reasonValid(e.reason,e.next==='approved_for_followup'?0:3)) ||
        s.ruleHistory.some(e=>!e || !uuid.test(e.id) || !ruleDefinition(e.ruleId) ||
          e.actor!==demoProfile('SUPER_ADMIN').id || !dateValid(e.at) || !validRule(e.previous) || !validRule(e.next) ||
          e.previous.id!==e.ruleId || e.next.id!==e.ruleId || !reasonValid(e.reason) || !Number.isSafeInteger(e.version) || e.version<1) ||
        new Set(s.decisions.map(e=>e.requestId)).size!==s.decisions.length ||
        new Set([...s.decisions,...s.ruleHistory].map(e=>e.id)).size!==s.decisions.length+s.ruleHistory.length)
        throw Error()
      for(const rule of s.rules) {
        const events=s.ruleHistory.filter(e=>e.ruleId===rule.id).slice().reverse()
        let current=defaultRules().find(r=>r.id===rule.id)!
        for(const [i,event] of events.entries()) {
          if(event.version!==i+1 || JSON.stringify(event.previous)!==JSON.stringify(current)) throw Error()
          current=event.next
        }
        if(JSON.stringify(current)!==JSON.stringify(rule)) throw Error()
      }
      return s
    } catch {throw new Error('Approval records are invalid.')}
  }
  function save(s:Store) {
    const {port}=readMockRecord(storage,approvalStoreKey)
    writeMockRecord(port,approvalStoreKey,s)
    notify()
  }
  function operation(s:Store,id:string) {
    if(typeof id!=='string' || !uuid.test(id)) throw new Error('Invalid operation reference.')
    if([...s.decisions,...s.ruleHistory].some(e=>e.id===id)) throw new Error('Operation already submitted.')
  }
  async function sources(signal:AbortSignal,only?:ApprovalKind):Promise<Omit<ApprovalItem,'reviewStatus'|'version'>[]> {
    const clients=[]
    let page=1,pages:number
    do {
      const result=await directory.list({page,size:50},signal)
      clients.push(...result.items.filter(c=>c.source==='shared'))
      pages=result.pages;page++
    } while(page<=pages)
    const items:Omit<ApprovalItem,'reviewStatus'|'version'>[]=[]
    for(const client of clients) {
      const owner=client.id
      const [accounts,kyc,creation]=await Promise.all([services.accounts.list(owner,signal),
        (!only || only==='kyc') && canReadKind('kyc')?services.verification.current(owner,signal):Promise.resolve(null),
        (!only || only==='account') && canReadKind('account')?services.accounts.creation.requests(owner,signal):Promise.resolve([])])
      const add=(kind:ApprovalKind,ref:string,submittedAt:string,status:string,amount:Money|null,
        reservation:ApprovalItem['reservation'],safeDetail:string,revision:unknown,reservationAmount:Money|null=null)=>{
        if(!canReadKind(kind) || !validReference(kind,ref) || !dateValid(submittedAt)) return
        items.push({id:requestKey(kind,ref),kind,sourceReference:ref,clientId:owner,clientReference:client.reference,
          submittedAt,sourceStatus:status,amount,reservation,reservationAmount,safeDetail,
          revision:JSON.stringify([owner,ref,status,revision])})
      }
      const seenAccounts=new Set<string>()
      for(const account of accounts.items) {
        if(seenAccounts.has(account.id)) continue
        seenAccounts.add(account.id)
        if((!only || only==='deposit') && hasPermission(session,'deposits:view')) for(const d of await services.deposits.forAccount(owner,account.id,signal)) {
          if(d.ownerId!==owner || d.accountId!==account.id) continue
          const amounts=[d.amounts.requested,d.amounts.providerFee,d.amounts.brokerageFee,d.amounts.payable,d.amounts.credited]
            .map(m=>m?{minor:m.minor,currency:m.currency}:null)
          add('deposit',d.id,d.createdAt,d.status,amounts[0],null,'Trading account · '+account.reference,
            [d.accountId,d.methodId,amounts,d.history.map(h=>[h.status,h.at])])
        }
        if((only && only!=='withdrawal') || !hasPermission(session,'withdrawals:view')) continue
        for(const w of await services.withdrawals.forAccount(owner,account.id,signal)) {
          if(w.ownerId!==owner || w.accountId!==account.id) continue
          const hold=reservationFor(w)
          add('withdrawal',w.id,w.createdAt,w.status,w.amounts.requested,hold.state,
            'Trading account · '+account.reference,[w.accountId,w.methodId,w.destination.id,w.history.map(h=>[h.status,h.at]),
              [w.amounts.requested,w.amounts.providerFee,w.amounts.brokerageFee,w.amounts.debit,w.amounts.payout]
                .map(m=>m?[m.minor,m.currency]:null),hold.state,hold.amount.minor],hold.amount)
        }
      }
      if(kyc?.ownerId===owner) for(const r of kyc.requests) {
        if(r.ownerId!==owner) continue
        add('kyc',r.id,r.submittedAt,r.status,null,null,'Verification submission',r.history.map(h=>[h.status,h.at]))
      }
      for(const r of creation) {
        if(r.ownerId!==owner || r.configuration.kind!=='live') continue
        add('account',r.id,r.createdAt,r.status,null,null,'Live account · '+r.configuration.platform,
          [r.configuration,r.createdAt])
      }
    }
    signal.throwIfAborted()
    const depositCounts=new Map<string,number>()
    items.filter(i=>i.kind==='deposit' || i.kind==='withdrawal').forEach(i=>depositCounts.set(i.id,(depositCounts.get(i.id)??0)+1))
    return [...new Map(items.filter(i=>(i.kind!=='deposit' && i.kind!=='withdrawal') || depositCounts.get(i.id)===1).map(i=>[i.id,i])).values()]
  }
  const eligible=(i:Pick<ApprovalItem,'kind'|'sourceStatus'>)=>i.kind==='account' || i.kind==='deposit'?i.sourceStatus==='pending':i.sourceStatus==='pending_review'
  async function projection(signal:AbortSignal,only?:ApprovalKind) {
    const s=read(),all=await sources(signal,only)
    return all.filter(i=>eligible(i) || s.decisions.some(e=>e.requestId===i.id)).map(i=>{
      const event=s.decisions.find(e=>e.requestId===i.id)
      return {...i,reviewStatus:event?.next ?? 'pending',version:event?.version ?? 0} as ApprovalItem
    })
  }
  return {
    async list(q:{search?:string;kind?:ApprovalKind|'';status?:ReviewStatus|'';from?:string;to?:string;
      sort?:'newest'|'oldest';page?:number;size?:number},signal:AbortSignal) {
      auth('approvals:view',signal)
      const all=await projection(signal),decisions=read().decisions.filter(e=>canReadKind(e.kind)),term=(q.search ?? '').trim().toLowerCase()
      const summary={pending:all.filter(i=>i.reviewStatus==='pending' && eligible(i)).length,
        approved:decisions.filter(i=>i.next==='approved_for_followup').length,
        rejected:decisions.filter(i=>i.next==='rejected').length,
        followup:all.filter(i=>i.reviewStatus==='approved_for_followup' && eligible(i)).length,
        sourcePending:all.filter(eligible).length}
      const rows=all.filter(i=>(!term || [i.id,i.clientReference,i.kind].some(v=>v.toLowerCase().includes(term))) &&
        (!q.kind || i.kind===q.kind) && (!q.status || i.reviewStatus===q.status) &&
        (!q.from || i.submittedAt.slice(0,10)>=q.from) && (!q.to || i.submittedAt.slice(0,10)<=q.to))
      rows.sort((a,b)=>(q.sort==='oldest'?1:-1)*(Date.parse(a.submittedAt)-Date.parse(b.submittedAt)) || a.id.localeCompare(b.id))
      const size=[10,25,50].includes(q.size ?? 10)?q.size ?? 10:10,pages=Math.max(1,Math.ceil(rows.length/size))
      const page=Math.min(pages,Math.max(1,Math.floor(q.page || 1)))
      return {items:rows.slice((page-1)*size,page*size),total:rows.length,page,pages,summary}
    },
    async kycProjections(signal:AbortSignal) {
      auth('approvals:view',signal)
      return (await projection(signal)).filter(i=>i.kind==='kyc')
    },
    async depositProjections(signal:AbortSignal) {
      auth('approvals:view',signal);auth('deposits:view',signal)
      return projection(signal,'deposit')
    },
    async withdrawalProjections(signal:AbortSignal) {
      auth('approvals:view',signal);auth('withdrawals:view',signal)
      return projection(signal,'withdrawal')
    },
    async get(id:string,signal:AbortSignal) {
      auth('approvals:view',signal)
      return (await projection(signal)).find(i=>i.id===id) ?? null
    },
    async history(signal:AbortSignal,requestId?:string) {
      auth('approvals:history:view',signal)
      return read().decisions.filter(e=>canReadHistory(e.kind) && (!requestId || e.requestId===requestId))
    },
    async rules(signal:AbortSignal) {
      auth('approvals:rules:view',signal)
      const s=read()
      return {rules:s.rules.map(r=>({...r,version:s.ruleHistory.filter(e=>e.ruleId===r.id).length,
        definition:ruleDefinition(r.id)!})),history:hasPermission(session,'approvals:history:view')?s.ruleHistory:[]}
    },
    async decide(input:DecisionInput,signal:AbortSignal) {
      auth('approvals:review',signal)
      if(!['approved_for_followup','rejected','information_requested'].includes(input.outcome) ||
        (input.outcome==='information_requested' ? !steps.includes(input.affectedStep!) : input.affectedStep!==undefined) ||
        !reasonValid(input.reason,input.outcome==='approved_for_followup'?0:3)) throw new Error('A valid decision and reason are required.')
      return withApprovalLock(async()=>{
        signal.throwIfAborted()
        const s=read();operation(s,input.operationId)
        const item=(await projection(signal)).find(i=>i.id===input.requestId)
        if(!item || !eligible(item) || item.reviewStatus!=='pending' || item.clientId===session.user.id)
          throw new Error('Request is unavailable for review.')
        if(item.version!==input.expectedVersion || item.revision!==input.sourceRevision) throw new Error('Request changed. Refresh before reviewing.')
        if(item.kind==='kyc') auth('kyc:review',signal)
        if(item.kind==='account') auth('trading-accounts:review',signal)
        if(item.kind==='deposit') auth('deposits:review',signal)
        if(item.kind==='withdrawal') auth('withdrawals:review',signal)
        if(input.outcome==='information_requested') {
          if(item.kind!=='kyc') throw new Error('Information requests are available for KYC only.')
        }
        const event:ReviewEvent={id:input.operationId,requestId:item.id,sourceReference:item.sourceReference,kind:item.kind,
          actor:session.user.id,at:new Date().toISOString(),previous:'pending',next:input.outcome,reason:input.reason.trim(),version:1,
          ...(input.affectedStep ? {affectedStep:input.affectedStep} : {})}
        s.decisions.unshift(event);save(s);return event
      })
    },
    async configure(input:RuleInput,signal:AbortSignal) {
      auth('approvals:rules:configure',signal)
      const definition=ruleDefinition(input.id)
      const next={id:input.id,required:input.required,approver:input.approver} as RuleConfig
      if(!definition || !validRule(next) || !reasonValid(input.reason)) throw new Error('Invalid or protected approval rule.')
      return withApprovalLock(()=>{
        signal.throwIfAborted()
        const s=read();operation(s,input.operationId)
        const previous=s.rules.find(r=>r.id===input.id)!
        const version=s.ruleHistory.filter(e=>e.ruleId===input.id).length
        if(version!==input.expectedVersion) throw new Error('Rule changed. Refresh before editing.')
        if(previous.required===next.required) throw new Error('No rule changes to save.')
        s.rules=s.rules.map(r=>r.id===input.id?next:r)
        s.ruleHistory.unshift({id:input.operationId,ruleId:input.id,actor:session.user.id,at:new Date().toISOString(),
          previous,next,reason:input.reason.trim(),version:version+1})
        save(s)
      })
    },
  }
}
export type ApprovalCenter=ReturnType<typeof createApprovalCenter>
