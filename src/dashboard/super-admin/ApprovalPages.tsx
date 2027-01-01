import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Clock, LockKeyhole, X } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { money, transactionDate } from '../format'
import { approvalPath, type ApprovalCenter, type ApprovalItem, type ApprovalKind, type ReviewStatus } from './approvalCenter'
import type { RuleConfig } from './approvalRules'
import './approvals.css'

const base='/super-admin/approvals'
const kinds:Record<ApprovalKind,string>={withdrawal:'Withdrawal',kyc:'KYC verification',account:'Live account',deposit:'Deposit'}
const statuses:Record<ReviewStatus,string>={pending:'Pending review',approved_for_followup:'Approved for follow-up',rejected:'Review rejected',information_requested:'Information requested'}
const badge=(status:ReviewStatus)=><span className={'approval-badge '+status}>{statuses[status]}</span>
type Props={service:ApprovalCenter;session:PortalSession;revision:number}

function Links({session}:{session:PortalSession}) {
  return <nav className="approval-links" aria-label="Approval Center sections">
    <SiteLink href={base}>Request queue</SiteLink>
    {hasPermission(session,'approvals:rules:view') && <SiteLink href={base+'/rules'}>Approval rules</SiteLink>}
    {hasPermission(session,'approvals:history:view') && <SiteLink href={base+'/history'}>Decision history</SiteLink>}
  </nav>
}
function Heading({title,description,session}:{title:string;description:string;session:PortalSession}) {
  return <><div className="sc-heading"><div><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Back to dashboard</SiteLink> / Approval Center</p>
    <h2>{title}</h2><p>{description}</p></div></div><Links session={session}/></>
}
export function ApprovalQueue({service,session,revision}:Props) {
  const [query,setQuery]=useState<{search:string;kind:ApprovalKind|'';status:ReviewStatus|'';from:string;to:string;
    sort:'newest'|'oldest';page:number}>({search:'',kind:'',status:'',from:'',to:'',sort:'newest',page:1})
  const load=useCallback((signal:AbortSignal)=>service.list({...query,size:10},signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  function update(p:Partial<typeof query>) {setQuery(q=>({...q,...p,page:p.page ?? 1}))}
  const cards=[['Pending review',data?.summary.pending,Clock],['Approved decisions',data?.summary.approved,Check],
    ['Rejected decisions',data?.summary.rejected,X],['Awaiting follow-up',data?.summary.followup,ClipboardCheck]] as const
  return <section className="sc-page approvals-page">
    <Heading title="Approval Center" description="Review shared requests and manage simulated approval policies." session={session}/>
    <div className="sc-metrics">{cards.map(([label,value,Icon])=><GlassPanel key={label} className="sc-metric">
      <div className="am-metric-content"><Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value ?? '—'}</strong></span></div>
    </GlassPanel>)}</div>
    <p className="sc-note">Current source requests and all recorded review decisions, across all dates. Source pending: {data?.summary.sourcePending ?? '—'}.
      Approved reviews await follow-up and do not execute source operations.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="am-filters approval-filters">
        <label>Search<input value={query.search} onChange={e=>update({search:e.target.value})} placeholder="Request or client reference"/></label>
        <label>Request type<select value={query.kind} onChange={e=>update({kind:e.target.value as typeof query.kind})}>
          <option value="">All types</option>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>Review status<select value={query.status} onChange={e=>update({status:e.target.value as typeof query.status})}>
          <option value="">All statuses</option>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>From (UTC)<input type="date" value={query.from} onChange={e=>update({from:e.target.value})}/></label>
        <label>To (UTC)<input type="date" value={query.to} onChange={e=>update({to:e.target.value})}/></label>
        <label>Sort<select value={query.sort} onChange={e=>update({sort:e.target.value as typeof query.sort})}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
      </div>
      {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
        !data?.items.length?<div className="sc-empty"><h3>No matching requests</h3><p>There are no shared requests matching these filters.</p>
          <button onClick={()=>update({search:'',kind:'',status:'',from:'',to:'',sort:'newest'})}>Clear filters</button></div>:<>
          <div className="sc-table-scroll"><table className="sc-table"><thead><tr>
            {['Request reference','Client reference','Type','Submitted','Amount','Review status','Details'].map(c=><th key={c} scope="col">{c}</th>)}
          </tr></thead><tbody>{data.items.map(i=><tr key={i.id}><td>{i.sourceReference}</td>
            <td data-label="Client">{i.clientReference}</td><td data-label="Type">{kinds[i.kind]}</td>
            <td data-label="Submitted">{transactionDate(i.submittedAt)}</td><td data-label="Amount">{i.amount?money(i.amount):'—'}</td>
            <td data-label="Review status">{badge(i.reviewStatus)}</td><td><SiteLink href={approvalPath(i.id)} aria-label={'Review '+i.sourceReference}>View <ArrowRight size={14}/></SiteLink></td>
          </tr>)}</tbody></table></div>
          <div className="sc-pagination"><span>Page {data.page} of {data.pages} · {data.total} requests</span>
            <button disabled={data.page<=1} onClick={()=>update({page:data.page-1})}>Previous</button>
            <button disabled={data.page>=data.pages} onClick={()=>update({page:data.page+1})}>Next</button></div></>}
    </GlassPanel>
  </section>
}
function ReviewDialog({service,item,outcome,close}:{service:ApprovalCenter;item:ApprovalItem;
  outcome:'approved_for_followup'|'rejected';close:()=>void}) {
  const [reason,setReason]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false)
  const op=useRef(crypto.randomUUID()),lock=useRef(false)
  useEffect(()=>{document.getElementById('dialog-heading')?.focus()},[saved])
  async function submit() {
    if(lock.current) return
    lock.current=true;setBusy(true);setError('')
    try {
      await service.decide({operationId:op.current,requestId:item.id,expectedVersion:item.version,
        sourceRevision:item.revision,outcome,reason},new AbortController().signal)
      setSaved(true)
    } catch(e) {setError(e instanceof Error?e.message:'Review could not be saved.')}
    finally {lock.current=false;setBusy(false)}
  }
  return <Modal className="sc-management-dialog approval-dialog" onClose={()=>{if(!busy) close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{saved?'Review recorded':'Confirm review decision'}</h2>
    {saved?<div role="status"><p>Review metadata saved. The source operation remains unchanged.</p><button onClick={close}>Done</button></div>:
      <><dl className="sc-fields">{[['Request',item.sourceReference],['Client',item.clientReference],
        ['Source status',item.sourceStatus],['Proposed outcome',statuses[outcome]]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="sc-note">This records a simulated review only. No funds, reservations, KYC or account status will change.</p>
        <label>{outcome==='rejected'?'Required rejection reason':'Review reason (optional)'}
          <textarea value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/></label>
        {error && <p role="alert">{error}</p>}
        <div className="sc-actions"><button disabled={busy} onClick={close}>Cancel</button>
          <button className="portal-primary" disabled={busy || outcome==='rejected' && reason.trim().length<3}
            onClick={()=>void submit()}>{busy?'Saving…':'Confirm decision'}</button></div></>}
  </Modal>
}
function HistoryRows({events}:{events:Awaited<ReturnType<ApprovalCenter['history']>>}) {
  if(!events.length) return <p>No review decisions recorded.</p>
  return <div className="sc-admin-feed">{events.map(e=><article key={e.id}>
    <strong>{statuses[e.next]} · <SiteLink href={approvalPath(e.requestId)}>{e.sourceReference}</SiteLink></strong>
    <time dateTime={e.at}>{transactionDate(e.at)}</time><p>Reviewer · {e.actor}</p>
    <p>Pending review → {statuses[e.next]}</p>{e.affectedStep && <p>Step · {e.affectedStep}</p>}{e.reason && <p>Reason · {e.reason}</p>}<small>Operation {e.id}</small>
  </article>)}</div>
}
export function ApprovalDetails({service,session,revision,id}:Props & {id:string}) {
  const load=useCallback((signal:AbortSignal)=>service.get(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  const hist=useCallback((signal:AbortSignal)=>service.history(signal,id),[service,id])
  const history=usePortalResource(hist,revision,hasPermission(session,'approvals:history:view'))
  const [outcome,setOutcome]=useState<'approved_for_followup'|'rejected'|null>(null)
  const [snapshot,setSnapshot]=useState<ApprovalItem|null>(null)
  const trigger=useRef<HTMLElement|null>(null)
  useLayoutEffect(()=>{if(!outcome && trigger.current) {
    if(trigger.current.isConnected) trigger.current.focus()
    else document.querySelector<HTMLElement>('.approvals-page .sc-back')?.focus()
    trigger.current=null
  }},[outcome])
  const item=resource.state.status==='success'?resource.state.data:null
  const eligible=item && item.reviewStatus==='pending' && (item.kind==='account' || item.kind==='deposit'?item.sourceStatus==='pending':item.sourceStatus==='pending_review')
  return <section className="sc-page approvals-page">
    <SiteLink className="sc-back" href={base}><ArrowLeft size={16}/> Back to Approval Center</SiteLink>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      !item?<GlassPanel className="sc-section" interactive={false}><h2>Request unavailable</h2><p>This request could not be resolved.</p></GlassPanel>:
      <><GlassPanel className="sc-section" interactive={false}><h2>Request details</h2>{badge(item.reviewStatus)}
        <dl className="sc-fields">{[['Request reference',item.sourceReference],['Request type',kinds[item.kind]],
          ['Client reference',<SiteLink key="client" href={'/super-admin/users/'+encodeURIComponent(item.clientId)}>{item.clientReference}</SiteLink>],
          ['Submitted',transactionDate(item.submittedAt)],['Source status',item.sourceStatus],['Details',item.safeDetail],
          ['Requested amount',item.amount?money(item.amount):'Not applicable'],['Reservation',item.reservation ?? 'Not applicable'],
          ['Reservation amount',item.reservationAmount?money(item.reservationAmount):'Not applicable']
        ].map(([k,v])=><div key={String(k)}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="sc-note">Review decisions are local simulations. Source execution remains unavailable.</p>
        {eligible && hasPermission(session,'approvals:review') && (item.kind!=='kyc' || hasPermission(session,'kyc:review')) &&
          (item.kind!=='account' || hasPermission(session,'trading-accounts:review')) &&
          (item.kind!=='deposit' || hasPermission(session,'deposits:review')) &&
          (item.kind!=='withdrawal' || hasPermission(session,'withdrawals:review')) && <div className="sc-actions">
          {(['approved_for_followup','rejected'] as const).map(o=><button key={o} onClick={e=>{
            trigger.current=e.currentTarget;setSnapshot(item);setOutcome(o)
          }}>{o==='rejected'?'Reject review':'Approve for follow-up'}</button>)}</div>}
      </GlassPanel>
      {hasPermission(session,'approvals:history:view') && <GlassPanel className="sc-section" interactive={false}><h3>Review history</h3>
        {history.state.status==='success'?<HistoryRows events={history.state.data}/>:<ResourceStatus status={history.state.status} retry={history.retry}/>}
      </GlassPanel>}</>}
    {outcome && snapshot && <ReviewDialog service={service} item={snapshot} outcome={outcome} close={()=>setOutcome(null)}/>}
  </section>
}
function RuleDialog({service,rule,close,canConfigure}:{service:ApprovalCenter;rule:RuleConfig & {version:number;definition:{name:string;protected:boolean;behavior:string}};close:()=>void;canConfigure:boolean}) {
  const [required,setRequired]=useState(rule.required),[reason,setReason]=useState(''),[review,setReview]=useState(false)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false)
  const op=useRef(crypto.randomUUID()),lock=useRef(false)
  useEffect(()=>{document.getElementById('dialog-heading')?.focus()},[saved,review])
  async function save() {
    if(lock.current) return
    lock.current=true;setBusy(true)
    try {await service.configure({operationId:op.current,id:rule.id,expectedVersion:rule.version,required,
      approver:'SUPER_ADMIN',reason},new AbortController().signal);setSaved(true)}
    catch(e) {setError(e instanceof Error?e.message:'Unable to save rule.')}
    finally {lock.current=false;setBusy(false)}
  }
  return <Modal className="sc-management-dialog approval-dialog" onClose={()=>{if(!busy) close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{saved?'Rule preview saved':review?'Review rule change':rule.definition.name}</h2>
    {saved?<div role="status"><p>Local preview updated. Service authorization remains unchanged.</p><button onClick={close}>Done</button></div>:
      <><p>{rule.definition.behavior}</p><p>Approver · Super Admin</p>
        {rule.definition.protected?<p><LockKeyhole size={15}/> Protected rule · Approval cannot be disabled.</p>:!canConfigure?<p>Read-only rule preview · Required {rule.required?'Yes':'No'}</p>:
          review?<p>Required · {rule.required?'Yes':'No'} → {required?'Yes':'No'}</p>:
          <><label><input type="checkbox" checked={required} onChange={e=>setRequired(e.target.checked)}/> Require approval in preview</label>
            <label>Required reason<textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label></>}
        <p className="sc-note">Future policy preview only. No source service enforcement is changed.</p>
        {error && <p role="alert">{error}</p>}
        <div className="sc-actions"><button onClick={close}>Cancel</button>
          {!rule.definition.protected && canConfigure && (review?<><button onClick={()=>setReview(false)}>Back</button>
            <button disabled={busy} className="portal-primary" onClick={()=>void save()}>Confirm rule change</button></>:
            <button className="portal-primary" disabled={required===rule.required || reason.trim().length<3} onClick={()=>setReview(true)}>Review change</button>)}
        </div></>}
  </Modal>
}
export function ApprovalRules({service,session,revision}:Props) {
  const load=useCallback((signal:AbortSignal)=>service.rules(signal),[service])
  const resource=usePortalResource(load,revision,true)
  type Rule=Awaited<ReturnType<ApprovalCenter['rules']>>['rules'][number]
  const [selected,setSelected]=useState<Rule|null>(null),trigger=useRef<HTMLElement|null>(null)
  useLayoutEffect(()=>{if(!selected && trigger.current) {trigger.current.focus();trigger.current=null}},[selected])
  return <section className="sc-page approvals-page"><Heading title="Approval rules" description="Simulated policy configuration and protected actions." session={session}/>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:
      <div className="approval-rule-grid">{resource.state.data.rules.map(r=><GlassPanel key={r.id} className="sc-section" interactive={false}>
        <h3>{r.definition.name}</h3><p>{r.definition.scope}</p><p>{r.definition.source}</p>
        <p>Preview required · {r.required?'Yes':'No'} · Super Admin</p><p>{r.definition.behavior}</p>
        <button onClick={e=>{trigger.current=e.currentTarget;setSelected(r)}}>{r.definition.protected?'View protected rule':
          hasPermission(session,'approvals:rules:configure')?'Configure preview':'View rule'}</button>
      </GlassPanel>)}</div>}
    {resource.state.status==='success' && hasPermission(session,'approvals:history:view') &&
      <GlassPanel className="sc-section" interactive={false}><h3>Rule change history</h3>
        {!resource.state.data.history.length?<p>No rule changes recorded.</p>:
          <div className="sc-admin-feed">{resource.state.data.history.map(e=><article key={e.id}>
            <strong>{e.ruleId} · Preview change</strong><time dateTime={e.at}>{transactionDate(e.at)}</time>
            <p>Required {e.previous.required?'Yes':'No'} → {e.next.required?'Yes':'No'}</p>
            <p>Actor · {e.actor}</p><p>Reason · {e.reason}</p><small>Operation {e.id}</small>
          </article>)}</div>}</GlassPanel>}
    {selected && <RuleDialog service={service} rule={selected} canConfigure={hasPermission(session,'approvals:rules:configure')} close={()=>setSelected(null)}/>}
  </section>
}
export function ApprovalHistory({service,session,revision}:Props) {
  const load=useCallback((signal:AbortSignal)=>service.history(signal),[service])
  const resource=usePortalResource(load,revision,true)
  return <section className="sc-page approvals-page"><Heading title="Decision history" description="Local simulated review outcomes across all dates." session={session}/>
    <GlassPanel className="sc-section" interactive={false}>{resource.state.status==='success'?<HistoryRows events={resource.state.data}/>:
      <ResourceStatus status={resource.state.status} retry={resource.retry}/>}</GlassPanel>
  </section>
}
