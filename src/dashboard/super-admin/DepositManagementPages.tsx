import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Banknote, CheckCircle2, Clock, CreditCard, Filter, Search } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalSession } from '../domain'
import type { PaymentMethodId, TransactionStatus } from '../financialDomain'
import { depositOptions, transactionLabels } from '../depositConfig'
import { money, transactionDate } from '../format'
import { hasPermission } from '../permissions'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { approvalPath, type ReviewStatus } from './approvalCenter'
import { depositPath, type createDepositManagement, type DepositQuery, type DepositRow, type DepositReview } from './depositManagement'
import { initialDepositNavigation, type DepositNavigation } from './depositNavigation'
import './clients.css'
import './depositManagement.css'

type Service=ReturnType<typeof createDepositManagement>
const statuses=Object.keys(transactionLabels) as TransactionStatus[]
const reviewLabels:Record<ReviewStatus,string>={pending:'Pending review',approved_for_followup:'Approved for follow-up',
  rejected:'Review rejected',information_requested:'Information requested'}
function Status({status}:{status:TransactionStatus}) {
  return <span className={'sa-badge '+(status==='completed'?'positive':['failed','rejected','expired'].includes(status)?'negative':'limited')}>{transactionLabels[status]}</span>
}
function Fields({items}:{items:[string,string][]}) {
  return <dl className="sc-fields">{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function Filters({query,apply,close}:{query:DepositQuery;apply:(q:DepositQuery)=>void;close:()=>void}) {
  const [draft,setDraft]=useState(query)
  const patch=(v:DepositQuery)=>setDraft(q=>({...q,...v}))
  const invalid=!!draft.from && !!draft.to && draft.from>draft.to
  return <Modal drawer className="sc-filter-drawer" onClose={close}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Deposit filters</h2>
    <form onSubmit={e=>{e.preventDefault();if(!invalid){apply(draft);close()}}}>
      <label>Source status<select value={draft.status??''} onChange={e=>patch({status:e.target.value as DepositQuery['status']})}>
        <option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{transactionLabels[s]}</option>)}</select></label>
      <label>Payment method<select value={draft.method??''} onChange={e=>patch({method:e.target.value as PaymentMethodId|''})}>
        <option value="">All methods</option>{depositOptions.methods.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
      <label>Client reference<input value={draft.client??''} onChange={e=>patch({client:e.target.value.trim()})}/></label>
      <label>Review outcome<select value={draft.outcome??''} onChange={e=>patch({outcome:e.target.value as DepositQuery['outcome']})}>
        <option value="">All outcomes</option>{Object.entries(reviewLabels).filter(([k])=>k!=='information_requested').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Created from<input type="date" value={draft.from??''} onChange={e=>patch({from:e.target.value})}/></label>
      <label>Created to<input type="date" value={draft.to??''} onChange={e=>patch({to:e.target.value})}/></label>
      {invalid && <p role="alert">The end date must follow the start date.</p>}
      <div className="sc-actions"><button type="button" onClick={()=>setDraft({search:query.search})}>Reset filters</button>
        <button className="portal-primary" disabled={invalid}>Apply filters</button></div>
    </form>
  </Modal>
}
export function DepositDirectory({service,revision,navigation,setNavigation}:{service:Service;revision:number
  navigation:DepositNavigation;setNavigation:Dispatch<SetStateAction<DepositNavigation>>}) {
  const query=navigation.query
  const [term,setTerm]=useState(query.search??''),[filters,setFilters]=useState(false)
  useEffect(()=>{const timer=window.setTimeout(()=>setNavigation(n=>n.query.search===term?n:
    {query:{...n.query,search:term,page:1},scroll:0}),250);return ()=>clearTimeout(timer)},[term,setNavigation])
  const load=useCallback((signal:AbortSignal)=>service.listDeposits(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  useLayoutEffect(()=>{if(data && navigation.scroll){window.scrollTo({top:navigation.scroll,behavior:'instant'});
    setNavigation(n=>({...n,scroll:0}))}},[data,navigation.scroll,setNavigation])
  const update=(q:DepositQuery)=>setNavigation({query:{...q,page:q.page??1},scroll:0})
  const reset=()=>{setTerm('');update(initialDepositNavigation().query)}
  const remember=()=>setNavigation(n=>({...n,scroll:window.scrollY}))
  const keys=(['status','method','client','outcome','from','to'] as const).filter(k=>query[k])
  const amounts=data?.summary.completedAmounts??[]
  const completedAmount=!data?'—':data.summary.unavailable?'Unavailable':amounts.length?amounts.map(m=>money(m)+' '+m.currency).join(' · '):money({minor:0,currency:'USD'})+' USD'
  const cards=[['Total Deposit Requests',data?.summary.total, Banknote],['Pending Deposits',data?.summary.pending,Clock],
    ['Completed Deposits',data?.summary.completed,CheckCircle2],['Completed Deposit Amount',completedAmount,CreditCard]] as const
  return <section className="sc-page deposit-admin">
    <div className="sc-heading"><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Platform dashboard</SiteLink> / Deposits</p>
      <h2>Deposits</h2><p>Monitor deposit requests, payment methods and funding activity across the platform.</p></div>
    <div className="sc-metrics">{cards.map(([label,value,Icon])=><GlassPanel key={label} className="sc-metric" interactive={false}>
      <div className="deposit-metric"><Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value??'—'}</strong></span></div>
    </GlassPanel>)}</div>
    <p className="sc-note">Counts use the current filters across all dates unless a range is selected. Pending includes processing.
      Completed amount uses recorded credits from completed deposits only.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="sc-toolbar"><label className="sc-search"><Search size={18} aria-hidden/>
        <input aria-label="Search deposits" placeholder="Deposit, client or account reference" value={term} onChange={e=>setTerm(e.target.value)}/>
        {term && <button aria-label="Clear search" onClick={()=>setTerm('')}>×</button>}</label>
        <button className="sc-button" onClick={e=>{e.currentTarget.focus();setFilters(true)}}><Filter size={16}/> Filters{keys.length?' ('+keys.length+')':''}</button>
        <label className="sc-sort">Sort<select value={(query.sort??'created')+':'+(query.direction??'desc')} onChange={e=>{
          const [sort,direction]=e.target.value.split(':');update({...query,sort:sort as DepositQuery['sort'],direction:direction as DepositQuery['direction'],page:1})}}>
          {(['created','reference','client','amount','status'] as const).flatMap(s=>(['asc','desc'] as const).map(d=><option key={s+d} value={s+':'+d}>{s} · {d==='asc'?'Ascending':'Descending'}</option>))}</select></label>
      </div>
      {!!keys.length && <div className="sc-chips">{keys.map(k=><button key={k} onClick={()=>update({...query,[k]:undefined,page:1})}>{String(query[k])} ×</button>)}<button onClick={reset}>Clear all</button></div>}
      {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:<>
        <p className="sc-count" aria-live="polite">{data!.total} {data!.total===1?'request':'requests'} found</p>
        {!data!.items.length?<div className="sc-empty"><h3>{term||keys.length?'No matching deposits':'No deposit requests yet'}</h3>
          <p>{term||keys.length?'Try another search or clear filters.':'Submitted client deposits will appear here.'}</p>
          {(!!term||!!keys.length) && <button className="sc-button" onClick={reset}>Clear filters</button>}</div>:
          <div className="sc-table-scroll"><table className="sc-table deposit-table"><thead><tr>
            {['Deposit reference','Client','Trading account','Payment method','Requested amount','Currency','Status','Created','Actions'].map(h=><th key={h} scope="col">{h}</th>)}
          </tr></thead><tbody>{data!.items.map(r=><tr key={r.id}>
            <td data-label="Deposit"><SiteLink href={depositPath(r.id)} onClick={remember}>{r.id}</SiteLink></td>
            <td data-label="Client">{r.clientName}<small>{r.clientReference}</small></td><td data-label="Trading account">{r.accountReference}</td>
            <td data-label="Payment method">{r.methodLabel}</td><td data-label="Requested amount">{money(r.amounts.requested)}</td>
            <td data-label="Currency">{r.amounts.requested.currency}</td><td data-label="Status"><Status status={r.status}/></td>
            <td data-label="Created">{transactionDate(r.createdAt)}</td>
            <td data-label="Actions"><SiteLink className="deposit-view" aria-label={'View deposit '+r.id} href={depositPath(r.id)} onClick={remember}>View <ArrowRight size={14}/></SiteLink></td>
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
function ReviewDialog({service,row,outcome,close}:{service:Service;row:DepositRow;outcome:DepositReview['outcome'];close:()=>void}) {
  const [reason,setReason]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false)
  const [operationId]=useState(()=>crypto.randomUUID())
  const lock=useRef(false)
  async function submit() {
    if(lock.current || !row.review) return
    lock.current=true;setBusy(true);setError('')
    try {
      await service.submitReview({depositId:row.id,operationId,expectedVersion:row.review.version,sourceRevision:row.review.revision,outcome,reason},new AbortController().signal)
      setSaved(true)
    } catch(e) {setError(e instanceof Error?e.message:'Review could not be saved.')}
    finally {lock.current=false;setBusy(false)}
  }
  return <Modal className="sc-management-dialog approval-dialog" onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{saved?'Review recorded':'Confirm review decision'}</h2>
    {saved?<div role="status"><p>Review metadata saved. The deposit and account balance remain unchanged.</p><button onClick={close}>Done</button></div>:
      <><Fields items={[['Deposit reference',row.id],['Client reference',row.clientReference],['Source status',transactionLabels[row.status]],
        ['Proposed outcome',reviewLabels[outcome]]]}/>
        <p className="sc-note">Simulated review only. No payment is verified, no deposit status changes and no funds are credited.</p>
        <label>{outcome==='rejected'?'Required rejection reason':'Review reason (optional)'}
          <textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Do not enter payment credentials"/></label>
        {error && <p role="alert">{error}</p>}
        <div className="sc-actions"><button disabled={busy} onClick={close}>Cancel</button>
          <button className="portal-primary" disabled={busy || outcome==='rejected' && reason.trim().length<3} onClick={()=>void submit()}>{busy?'Saving…':'Confirm decision'}</button></div></>}
  </Modal>
}
const tabs=['Overview','Amount Breakdown','Payment Method','Transaction Timeline','Administrative Review'] as const
export function DepositDetails({id,service,session,revision}:{id:string;service:Service;session:PortalSession;revision:number}) {
  const [tab,setTab]=useState(0),[review,setReview]=useState<{outcome:DepositReview['outcome'];row:DepositRow}|null>(null)
  const trigger=useRef<HTMLElement|null>(null)
  useLayoutEffect(()=>{if(!review && trigger.current) {
    if(trigger.current.isConnected) trigger.current.focus()
    else document.getElementById('deposit-tab-4')?.focus()
    trigger.current=null
  }},[review])
  const load=useCallback((signal:AbortSignal)=>service.getDeposit(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  const row=resource.state.status==='success'?resource.state.data:null
  const canHistory=hasPermission(session,'deposits:history:view'),canReview=hasPermission(session,'deposits:review') && hasPermission(session,'approvals:review')
  const sectionLoad=useCallback(async(signal:AbortSignal)=>{
    if(tab===2) return {kind:'method' as const,data:await service.getPaymentMethod(id,signal)}
    if(tab===3 && canHistory) return {kind:'timeline' as const,data:await service.getDepositTimeline(id,signal)}
    if(tab===4 && canHistory) return {kind:'history' as const,data:await service.getReviewHistory(id,signal)}
    return null
  },[service,id,tab,canHistory])
  const section=usePortalResource(sectionLoad,revision,true)
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  const visible=tabs.map((name,i)=>({name,i})).filter(t=>t.i<3 || canHistory)
  return <section className="sc-page deposit-admin">
    <SiteLink className="sc-back" href="/super-admin/deposits"><ArrowLeft size={16}/> Back to Deposits</SiteLink>
    <p className="sc-crumb">Platform / Deposits / Request details</p>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:!row?
      <GlassPanel className="sc-section" interactive={false}><h2>Deposit unavailable</h2><p>This reference could not be resolved.</p></GlassPanel>:<>
      <GlassPanel className="sc-client-header" interactive={false}><span className="deposit-icon"><Banknote size={24}/></span>
        <div><h2>{row.id}</h2><p>{row.clientName} · {row.clientReference}</p></div><Status status={row.status}/></GlassPanel>
      <div className="sc-tabs" role="tablist" aria-label="Deposit sections">{visible.map(({name,i},index)=>
        <button key={i} id={'deposit-tab-'+i} role="tab" aria-selected={tab===i} aria-controls="deposit-panel" tabIndex={tab===i?0:-1}
          onClick={()=>setTab(i)} onKeyDown={e=>{
            if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
            e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?visible.length-1:(index+(e.key==='ArrowRight'?1:-1)+visible.length)%visible.length
            setTab(visible[n].i);document.getElementById('deposit-tab-'+visible[n].i)?.focus()
          }}>{name}</button>)}</div>
      <GlassPanel className="sc-section" interactive={false}><div role="tabpanel" id="deposit-panel" aria-labelledby={'deposit-tab-'+tab} tabIndex={0}>
        <h3>{tabs[tab]}</h3>
        {tab===0?<><Fields items={[['Deposit reference',row.id],['Transaction reference',row.transactionReference??'Unavailable'],['Client',row.clientName],['Client reference',row.clientReference],
          ['Trading account',row.accountReference],['Environment',row.environment==='live'?'Live':'Demo'],['Payment method',row.methodLabel],
          ['Source status',transactionLabels[row.status]],['Created',transactionDate(row.createdAt)]]}/>
          <div className="sc-actions"><SiteLink className="sc-button" href={'/super-admin/users/'+encodeURIComponent(row.clientId)}>View client <ArrowRight size={16}/></SiteLink>
            <SiteLink className="sc-button" href={'/super-admin/trading-accounts/'+encodeURIComponent(row.accountId)}>View trading account <ArrowRight size={16}/></SiteLink>
            {row.review && <SiteLink className="sc-button" href={approvalPath(row.review.id)}>Open Approval Center <ArrowRight size={16}/></SiteLink>}</div></>:
          tab===1?<><Fields items={([['Requested amount',row.amounts.requested],['Provider fee',row.amounts.providerFee],
            ['Brokerage fee',row.amounts.brokerageFee],['Payable amount',row.amounts.payable],
            [row.status==='completed'?'Credited amount':'Expected credit (quote)',row.amounts.credited]] as const)
            .map(([label,m])=>[label,m?money(m)+' '+m.currency:'Not configured'] as [string,string])}/>
            <p className="sc-note">{row.status==='completed'?'Completed source request.':'Quoted amounts do not confirm payment or a balance movement.'}</p></>:
          section.state.status!=='success'?<ResourceStatus status={section.state.status} retry={section.retry}/>:
          tab===2 && section.state.data?.kind==='method' && section.state.data.data?<>
            <Fields items={[['Method',section.state.data.data.label],['Availability',section.state.data.data.available?'Available in demo configuration':'Unavailable in demo configuration'],
              ['Supported currencies',section.state.data.data.currencies.join(', ')],['Demo minimum',money({minor:section.state.data.data.minimum,currency:'USD'})],
              ['Demo maximum',money({minor:section.state.data.data.maximum,currency:'USD'})]]}/>
            <p className="sc-note">{section.state.data.data.description} No provider is connected.</p></>:
          tab===3 && section.state.data?.kind==='timeline'?section.state.data.data.length?<ol className="sc-timeline">
            {section.state.data.data.map((e,i)=><li key={i}><strong>{transactionLabels[e.status]}</strong><time>{transactionDate(e.at)}</time></li>)}</ol>:<p>No source events recorded.</p>:
          tab===4 && section.state.data?.kind==='history'?<>
            <Fields items={[['Simulated review',row.review?reviewLabels[row.review.reviewStatus]:'Not in review queue']]}/>
            <p className="sc-note">Review outcomes do not confirm payment or change source status or balances.</p>
            {canReview && row.status==='pending' && row.review?.reviewStatus==='pending' && <div className="sc-actions">
              <button className="sc-button" onClick={e=>{trigger.current=e.currentTarget;e.currentTarget.focus();setReview({outcome:'approved_for_followup',row})}}>Approve for follow-up</button>
              <button className="sc-button" onClick={e=>{trigger.current=e.currentTarget;e.currentTarget.focus();setReview({outcome:'rejected',row})}}>Reject review</button></div>}
            {section.state.data.data.length?section.state.data.data.map(e=><div className="sc-record" key={e.id}>
              <strong>{reviewLabels[e.next]}</strong><p>{transactionDate(e.at)} · {e.actor}</p>{e.reason && <p>{e.reason}</p>}</div>):<p>No review decisions recorded.</p>}
          </>:<p>Information unavailable.</p>}
      </div></GlassPanel>
      {review && <ReviewDialog service={service} row={review.row} outcome={review.outcome} close={()=>setReview(null)}/>}
    </>}
  </section>
}
