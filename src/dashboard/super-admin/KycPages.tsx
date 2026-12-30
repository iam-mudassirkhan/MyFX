import { useCallback, useEffect, useLayoutEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Clock, FileText, Filter, Search, ShieldCheck, UsersRound } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalSession } from '../domain'
import type { DocumentCategory, VerificationStatus, VerificationStep } from '../kycDomain'
import { statusLabels, stepLabels, steps, verificationRequirements } from '../kycConfig'
import { transactionDate } from '../format'
import { hasPermission } from '../permissions'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { approvalPath } from './approvalCenter'
import { kycRequestPath, type createKycManagement, type KycQuery, type KycRow, type KycReview } from './kycManagement'
import './clients.css'
import './kycManagement.css'

import { initialKycNavigation, type KycNavigation } from './kycNavigation'

type Service=ReturnType<typeof createKycManagement>
const statuses=Object.keys(statusLabels) as VerificationStatus[]
const categories=[...verificationRequirements.identityTypes,...verificationRequirements.addressTypes]
const outcomeLabels={pending:'Pending review',approved_for_followup:'Approved for follow-up',rejected:'Review rejected',information_requested:'Information requested'}
const categoryLabel=(id:DocumentCategory)=>categories.find(c=>c.id===id)?.label??id
const date=(value:string)=>transactionDate(value)
function Status({status}:{status:VerificationStatus}) {
  return <span className={'sa-badge '+(status==='approved'?'positive':status==='rejected'||status==='restricted'?'negative':'limited')}>{statusLabels[status]}</span>
}
function Filters({query,apply,close}:{query:KycQuery;apply:(q:KycQuery)=>void;close:()=>void}) {
  const [draft,setDraft]=useState(query)
  const patch=(v:KycQuery)=>setDraft(q=>({...q,...v}))
  const invalid=!!draft.from && !!draft.to && draft.from>draft.to
  return <Modal drawer className="sc-filter-drawer" onClose={close}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Verification filters</h2>
    <form onSubmit={e=>{e.preventDefault();if(!invalid){apply(draft);close()}}}>
      <label>Source status<select value={draft.status??''} onChange={e=>patch({status:e.target.value as KycQuery['status']})}>
        <option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
      <label>Document category<select value={draft.category??''} onChange={e=>patch({category:e.target.value as KycQuery['category']})}>
        <option value="">All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      <label>Review outcome<select value={draft.outcome??''} onChange={e=>patch({outcome:e.target.value as KycQuery['outcome']})}>
        <option value="">All outcomes</option>{Object.entries(outcomeLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Submitted from<input type="date" value={draft.from??''} onChange={e=>patch({from:e.target.value})}/></label>
      <label>Submitted to<input type="date" value={draft.to??''} onChange={e=>patch({to:e.target.value})}/></label>
      {invalid && <p role="alert">The end date must follow the start date.</p>}
      <div className="sc-actions"><button type="button" onClick={()=>setDraft({search:query.search})}>Reset filters</button>
        <button className="portal-primary" disabled={invalid}>Apply filters</button></div>
    </form>
  </Modal>
}
export function KycDirectory({service,revision,navigation,setNavigation}:{service:Service;revision:number;navigation:KycNavigation;setNavigation:Dispatch<SetStateAction<KycNavigation>>}) {
  const query=navigation.query
  const [term,setTerm]=useState(query.search??''),[filters,setFilters]=useState(false)
  useEffect(()=>{const t=window.setTimeout(()=>setNavigation(n=>n.query.search===term?n:{query:{...n.query,search:term,page:1},scroll:0}),250)
    return ()=>clearTimeout(t)},[term,setNavigation])
  const load=useCallback((signal:AbortSignal)=>service.listVerificationRequests(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  useLayoutEffect(()=>{if(data && navigation.scroll){window.scrollTo({top:navigation.scroll,behavior:'instant'});setNavigation(n=>({...n,scroll:0}))}},[data,navigation.scroll,setNavigation])
  const update=(q:KycQuery)=>setNavigation({query:{...q,page:q.page??1},scroll:0})
  const reset=()=>{setTerm('');update(initialKycNavigation().query)}
  const keys=(['status','category','outcome','from','to'] as const).filter(k=>query[k])
  const cards=[['Total Verification Requests',data?.summary.total,UsersRound,{}],['Pending Review',data?.summary.pending,Clock,{status:'pending_review'}],
    ['Approved',data?.summary.approved,ShieldCheck,{status:'approved'}],['Additional Information Required',data?.summary.information,FileText,{status:'additional_information'}]] as const
  return <section className="sc-page kyc-admin">
    <div className="sc-heading"><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Platform dashboard</SiteLink> / KYC / Verification</p>
      <h2>KYC / Verification</h2><p>Review verification requests, monitor verification status and manage simulated review outcomes.</p></div>
    <div className="sc-metrics">{cards.map(([name,count,Icon,shortcut])=><GlassPanel key={name} className="sc-metric">
      <button onClick={()=>{setTerm('');update({...shortcut,search:'',sort:query.sort,direction:query.direction,size:query.size})}}>
        <Icon size={22} aria-hidden/><span><small>{name}</small><strong>{count??'—'}</strong></span></button></GlassPanel>)}</div>
    <p className="sc-note">Counts represent submitted source requests across the platform. Drafts are excluded. Review outcomes do not change source verification status.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="sc-toolbar"><label className="sc-search"><Search size={18} aria-hidden/><input aria-label="Search verification requests" placeholder="Request or client reference, client name" value={term} onChange={e=>setTerm(e.target.value)}/>
        {term && <button aria-label="Clear search" onClick={()=>setTerm('')}>×</button>}</label>
        <button className="sc-button" onClick={e=>{e.currentTarget.focus();setFilters(true)}}><Filter size={16}/> Filters{keys.length?' ('+keys.length+')':''}</button>
        <label className="sc-sort">Sort<select value={(query.sort??'submitted')+':'+(query.direction??'desc')} onChange={e=>{
          const [sort,direction]=e.target.value.split(':');update({...query,sort:sort as KycQuery['sort'],direction:direction as KycQuery['direction'],page:1})}}>
          {(['submitted','updated','client','reference'] as const).flatMap(s=>(['asc','desc'] as const).map(d=><option key={s+d} value={s+':'+d}>{s} · {d==='asc'?'Ascending':'Descending'}</option>))}</select></label>
      </div>
      {!!keys.length && <div className="sc-chips">{keys.map(k=><button key={k} onClick={()=>update({...query,[k]:undefined,page:1})}>{String(query[k])} ×</button>)}<button onClick={reset}>Clear all</button></div>}
      {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:<>
        <p className="sc-count" aria-live="polite">{data!.total} {data!.total===1?'request':'requests'} found</p>
        {!data!.items.length?<div className="sc-empty"><h3>{data!.summary.total?'No matching requests':'No verification requests yet'}</h3>
          <p>{data!.summary.total?'Try another search or clear your filters.':'Submitted client requests will appear here. Saved drafts stay in the Client Dashboard.'}</p>
          {!!keys.length || !!term ? <button className="sc-button" onClick={reset}>Clear filters</button>:null}</div>:
          <div className="sc-table-scroll"><table className="sc-table kyc-admin-table"><thead><tr>{['Request reference','Client','Source status','Submitted','Last update','Documents','Review','Actions'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
            <tbody>{data!.items.map(r=><tr key={r.id}><td data-label="Request"><SiteLink href={kycRequestPath(r.id)} onClick={()=>setNavigation(n=>({...n,scroll:window.scrollY}))}>{r.id}</SiteLink></td>
              <td data-label="Client">{r.clientName}<small>{r.clientReference}</small></td><td data-label="Source status"><Status status={r.status}/></td>
              <td data-label="Submitted">{date(r.submittedAt)}</td><td data-label="Last update">{date(r.updatedAt)}</td>
              <td data-label="Documents">{[...new Set(r.documents.map(d=>categoryLabel(d.category)))].join(', ')||'Unavailable'}</td>
              <td data-label="Review">{r.reviewStatus?outcomeLabels[r.reviewStatus]:'Unavailable'}</td>
              <td data-label="Actions"><SiteLink aria-label={'View request '+r.id} href={kycRequestPath(r.id)} onClick={()=>setNavigation(n=>({...n,scroll:window.scrollY}))}>View <ArrowRight size={14}/></SiteLink></td>
            </tr>)}</tbody></table></div>}
        <div className="sc-pagination"><span>Page {data!.page} of {data!.pages} · {data!.total} results</span>
          <label>Rows<select value={query.size??10} onChange={e=>update({...query,size:Number(e.target.value),page:1})}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={data!.page<=1} onClick={()=>update({...query,page:data!.page-1})}>Previous</button>
          <button disabled={data!.page>=data!.pages} onClick={()=>update({...query,page:data!.page+1})}>Next</button></div>
      </>}
    </GlassPanel>
    {filters && <Filters query={query} apply={q=>update({...q,page:1})} close={()=>setFilters(false)}/>}
  </section>
}
function Fields({items}:{items:[string,string][]}) {
  return <dl className="sc-fields">{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
const actions:Record<KycReview['outcome'],string>={approved_for_followup:'Approve for follow-up',rejected:'Reject review',information_requested:'Request additional information'}
function ReviewDialog({service,row,outcome,close}:{service:Service;row:KycRow;outcome:KycReview['outcome'];close:()=>void}) {
  const [reason,setReason]=useState(''),[step,setStep]=useState<VerificationStep>('identity'),[busy,setBusy]=useState(false)
  const [error,setError]=useState(''),[saved,setSaved]=useState(false),[operationId]=useState(()=>crypto.randomUUID())
  async function submit() {
    if(busy || !row.review) return
    setBusy(true);setError('')
    try {
      await service.submitSimulatedReview({requestId:row.id,operationId,expectedVersion:row.review.version,sourceRevision:row.review.revision,
        outcome,reason,...(outcome==='information_requested'?{affectedStep:step}:{})},new AbortController().signal)
      setSaved(true)
    } catch(e) {setError(e instanceof Error?e.message:'Could not save review.')}
    finally {setBusy(false)}
  }
  return <Modal className="sc-management-dialog approval-dialog" onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{saved?'Review recorded':'Confirm review decision'}</h2>
    {saved?<div role="status"><p>Review metadata saved. Source verification and account eligibility remain unchanged.</p><button onClick={close}>Done</button></div>:
      <><Fields items={[['Request reference',row.id],['Client reference',row.clientReference],['Source status',statusLabels[row.status]],['Proposed outcome',actions[outcome]]]}/>
        <p className="sc-note">Simulated review only. No client notification, KYC approval, account provisioning or financial action is executed.</p>
        {outcome==='information_requested' && <label>Affected verification step<select value={step} onChange={e=>setStep(e.target.value as VerificationStep)}>
          {steps.map(s=><option key={s} value={s}>{stepLabels[s]}</option>)}</select></label>}
        <label>{outcome==='approved_for_followup'?'Review reason (optional)':outcome==='rejected'?'Required rejection reason':'Required information reason'}
          <textarea value={reason} maxLength={500} onChange={e=>setReason(e.target.value)} placeholder="Do not include personal document data"/></label>
        {error && <p role="alert">{error}</p>}
        <div className="sc-actions"><button disabled={busy} onClick={close}>Cancel</button>
          <button className="portal-primary" disabled={busy || outcome!=='approved_for_followup' && reason.trim().length<3} onClick={()=>void submit()}>{busy?'Saving…':'Confirm decision'}</button></div></>}
  </Modal>
}
function DocumentSummary({documents}:{documents:KycRow['documents']}) {
  const [selected,setSelected]=useState<KycRow['documents'][number]|null>(null)
  return <>
    {documents.length?<div className="kyc-docs">{documents.map((d,i)=><div className="kyc-document" key={d.step+':'+d.side+':'+i}>
      <FileText size={24} aria-hidden/><strong>{categoryLabel(d.category)}</strong><span>{d.side} · {d.sampleId}</span>
      <small>Fictional sample available · {stepLabels[d.step]}</small>
      <button className="sc-button" onClick={e=>{e.currentTarget.focus();setSelected(d)}}>Preview sample</button>
    </div>)}</div>:<p>No supported sample references available.</p>}
    {selected && <Modal onClose={()=>setSelected(null)}>
      <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Fictional sample preview</h2>
      <div className="kyc-document"><FileText size={36} aria-hidden/><strong>SAMPLE DOCUMENT</strong>
        <span>{categoryLabel(selected.category)} · {selected.side} · {selected.sampleId}</span></div>
      <button className="sc-button" onClick={()=>setSelected(null)}>Close preview</button>
    </Modal>}
  </>
}
const tabs=['Overview','Verification Requirements','Document Summary','Review History'] as const
export function KycDetails({id,service,session,revision}:{id:string;service:Service;session:PortalSession;revision:number}) {
  const [tab,setTab]=useState(0),[review,setReview]=useState<{row:KycRow;outcome:KycReview['outcome']}|null>(null)
  const load=useCallback((signal:AbortSignal)=>service.getVerificationRequest(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  const row=resource.state.status==='success'?resource.state.data:null
  const canHistory=hasPermission(session,'kyc:history:view'),canReview=hasPermission(session,'kyc:review') && hasPermission(session,'approvals:review')
  const historyLoad=useCallback((signal:AbortSignal)=>tab===3 && canHistory?service.getVerificationHistory(id,signal):Promise.resolve(null),[service,id,tab,canHistory])
  const history=usePortalResource(historyLoad,revision,true)
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  return <section className="sc-page kyc-admin">
    <SiteLink className="sc-back" href="/super-admin/kyc"><ArrowLeft size={16}/> Back to KYC / Verification</SiteLink>
    <p className="sc-crumb">Platform / KYC / Verification / Request details</p>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:!row?
      <GlassPanel className="sc-section" interactive={false}><h2>Verification request unavailable</h2><p>This reference could not be resolved.</p></GlassPanel>:<>
      <GlassPanel className="sc-client-header" interactive={false}><span className="kyc-icon"><ShieldCheck size={24}/></span>
        <div><h2>{row.clientName}</h2><p>{row.id} · {row.clientReference}</p></div><Status status={row.status}/>
      </GlassPanel>
      <div className="sc-tabs" role="tablist" aria-label="Verification sections">{tabs.map((name,i)=>i===3 && !canHistory?null:
        <button key={name} id={'kyc-tab-'+i} role="tab" aria-selected={tab===i} aria-controls="kyc-panel" tabIndex={tab===i?0:-1}
          onClick={()=>setTab(i)} onKeyDown={e=>{
            if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
            e.preventDefault();const count=canHistory?4:3,n=e.key==='Home'?0:e.key==='End'?count-1:(i+(e.key==='ArrowRight'?1:-1)+count)%count
            setTab(n);document.getElementById('kyc-tab-'+n)?.focus()
          }}>{name}</button>)}</div>
      <GlassPanel className="sc-section" interactive={false}><div role="tabpanel" id="kyc-panel" aria-labelledby={'kyc-tab-'+tab} tabIndex={0}>
        <h3>{tabs[tab]}</h3>
        {tab===0?<>
          <Fields items={[['Request reference',row.id],['Client reference',row.clientReference],['Client name',row.clientName],
            ['Source status',statusLabels[row.status]],['Submitted',date(row.submittedAt)],['Last status update',date(row.updatedAt)],
            ['Simulated review',row.reviewStatus?outcomeLabels[row.reviewStatus]:'Unavailable']]}/>
          <div className="sc-actions"><SiteLink className="sc-button" href={'/super-admin/users/'+encodeURIComponent(row.clientId)}>View client <ArrowRight size={16}/></SiteLink>
            {row.review && <SiteLink className="sc-button" href={approvalPath(row.review.id)}>Open Approval Center <ArrowRight size={16}/></SiteLink>}</div>
          {canReview && row.status==='pending_review' && row.reviewStatus==='pending' && <div className="kyc-review-actions">
            <p className="sc-note">Review actions record a local outcome only. Source KYC and account eligibility remain unchanged.</p>
            <div className="sc-actions">{(Object.keys(actions) as KycReview['outcome'][]).map(outcome=><button className="sc-button" key={outcome}
              onClick={e=>{e.currentTarget.focus();setReview({row,outcome})}}>{actions[outcome]}</button>)}</div>
          </div>}
        </>:tab===1?<><Fields items={steps.map(step=>[step,stepLabels[step]+' · Submitted'])}/>
          <p className="sc-note">Requirements reflect the submitted fictional request. Personal information is withheld.</p></>:
          tab===2?<><p className="sc-note">Fictional sample references only. No identity images or personal documents are available.</p>
            <DocumentSummary documents={row.documents}/></>:
          history.state.status!=='success'?<ResourceStatus status={history.state.status} retry={history.retry}/>:<>
            <h4>Source status history</h4>{history.state.data?.source.length?<ol className="sc-timeline">{history.state.data.source.map((h,i)=>
              <li key={i}><strong>{statusLabels[h.status]}</strong><time>{date(h.at)}</time></li>)}</ol>:<p>No source events recorded.</p>}
            <h4>Simulated review history</h4>{history.state.data?.decisions.length?history.state.data.decisions.map(e=><div className="sc-record" key={e.id}>
              <strong>{outcomeLabels[e.next]}</strong><p>{date(e.at)} · {e.actor}</p>{e.affectedStep && <p>{stepLabels[e.affectedStep]}</p>}{e.reason && <p>{e.reason}</p>}</div>):
              <p>No review decisions recorded or available.</p>}</>}
      </div></GlassPanel>
      {review && <ReviewDialog service={service} row={review.row} outcome={review.outcome} close={()=>setReview(null)}/>}
    </>}
  </section>
}
