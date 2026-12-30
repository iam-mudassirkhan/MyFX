import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Banknote, CheckCircle2, Clock, Filter, LockKeyhole, Search } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalSession } from '../domain'
import type { WithdrawalMethodId, WithdrawalStatus } from '../withdrawalDomain'
import { withdrawalLabels, withdrawalOptions } from '../withdrawalConfig'
import { money, transactionDate } from '../format'
import { hasPermission } from '../permissions'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { approvalPath, type ReviewStatus } from './approvalCenter'
import { withdrawalPath, type createWithdrawalManagement, type WithdrawalQuery, type WithdrawalRow, type WithdrawalReview } from './withdrawalManagement'
import { initialWithdrawalNavigation, type WithdrawalNavigation } from './withdrawalNavigation'
import './clients.css'
import './depositManagement.css'
import './withdrawalManagement.css'

type Service=ReturnType<typeof createWithdrawalManagement>
const statuses=Object.keys(withdrawalLabels) as WithdrawalStatus[]
const methods=Object.fromEntries(withdrawalOptions.methods.map(m=>[m.id,m.label])) as Record<WithdrawalMethodId,string>
const reviews:Record<ReviewStatus,string>={pending:'Pending review',approved_for_followup:'Approved for follow-up',rejected:'Review rejected',information_requested:'Information requested'}
const title=(v:string)=>v.charAt(0).toUpperCase()+v.slice(1).replaceAll('_',' ')
function Status({status}:{status:WithdrawalStatus}) {
  return <span className={'sa-badge withdrawal-status withdrawal-status--'+status}>{withdrawalLabels[status]}</span>
}
function Reservation({state}:{state:WithdrawalRow['reservation']['state']}) {
  return <span className={'sa-badge '+(state==='held'?'limited':state==='consumed'?'positive':'')}>{title(state)}</span>
}
function Fields({items}:{items:[string,string][]}) {
  return <dl className="sc-fields">{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function Filters({query,apply,close}:{query:WithdrawalQuery;apply:(q:WithdrawalQuery)=>void;close:()=>void}) {
  const [draft,setDraft]=useState(query)
  const patch=(v:WithdrawalQuery)=>setDraft(q=>({...q,...v}))
  const invalid=!!draft.from && !!draft.to && draft.from>draft.to
  return <Modal drawer className="sc-filter-drawer" onClose={close}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Withdrawal filters</h2>
    <form onSubmit={e=>{e.preventDefault();if(!invalid){apply(draft);close()}}}>
      <label>Source status<select value={draft.status??''} onChange={e=>patch({status:e.target.value as WithdrawalQuery['status']})}>
        <option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{withdrawalLabels[s]}</option>)}</select></label>
      <label>Reservation state<select value={draft.reservation??''} onChange={e=>patch({reservation:e.target.value as WithdrawalQuery['reservation']})}>
        <option value="">All reservations</option>{(['held','released','consumed'] as const).map(s=><option key={s} value={s}>{title(s)}</option>)}</select></label>
      <label>Payout method<select value={draft.method??''} onChange={e=>patch({method:e.target.value as WithdrawalQuery['method']})}>
        <option value="">All methods</option>{Object.entries(methods).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Review outcome<select value={draft.outcome??''} onChange={e=>patch({outcome:e.target.value as WithdrawalQuery['outcome']})}>
        <option value="">All outcomes</option>{Object.entries(reviews).filter(([k])=>k!=='information_requested').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Created from<input type="date" value={draft.from??''} onChange={e=>patch({from:e.target.value})}/></label>
      <label>Created to<input type="date" value={draft.to??''} onChange={e=>patch({to:e.target.value})}/></label>
      {invalid && <p role="alert">The end date must follow the start date.</p>}
      <div className="sc-actions"><button type="button" onClick={()=>setDraft({search:query.search})}>Reset filters</button>
        <button className="portal-primary" disabled={invalid}>Apply filters</button></div>
    </form>
  </Modal>
}
export function WithdrawalDirectory({service,revision,navigation,setNavigation}:{service:Service;revision:number
  navigation:WithdrawalNavigation;setNavigation:Dispatch<SetStateAction<WithdrawalNavigation>>}) {
  const query=navigation.query
  const [term,setTerm]=useState(query.search??''),[filters,setFilters]=useState(false)
  useEffect(()=>{const timer=window.setTimeout(()=>setNavigation(n=>n.query.search===term?n:
    {query:{...n.query,search:term,page:1},scroll:0}),250);return ()=>clearTimeout(timer)},[term,setNavigation])
  const load=useCallback((signal:AbortSignal)=>service.listWithdrawals(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  useLayoutEffect(()=>{if(data && navigation.scroll){window.scrollTo({top:navigation.scroll,behavior:'instant'});
    setNavigation(n=>({...n,scroll:0}))}},[data,navigation.scroll,setNavigation])
  const update=(q:WithdrawalQuery)=>setNavigation({query:{...q,page:q.page??1},scroll:0})
  const reset=()=>{setTerm('');update(initialWithdrawalNavigation().query)}
  const remember=()=>setNavigation(n=>({...n,scroll:window.scrollY}))
  const keys=(['status','reservation','method','outcome','from','to'] as const).filter(k=>query[k])
  const held=data?(data.summary.held.length?data.summary.held.map(m=>money(m)+' '+m.currency).join(' · '):money({minor:0,currency:'USD'})+' USD'):'—'
  const cards=[['Total Withdrawal Requests',data?.summary.total,Banknote],['Pending Review',data?.summary.pending,Clock],
    ['Completed Withdrawals',data?.summary.completed,CheckCircle2],['Held Withdrawal Funds',held,LockKeyhole]] as const
  return <section className="sc-page deposit-admin withdrawal-admin">
    <div className="sc-heading"><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Platform dashboard</SiteLink> / Withdrawals</p>
      <h2>Withdrawals</h2><p>Monitor withdrawal requests, reserved funds and payout review activity across the platform.</p></div>
    <div className="sc-metrics">{cards.map(([label,value,Icon])=><GlassPanel key={label} className="sc-metric" interactive={false}>
      <div className="deposit-metric"><Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value??'—'}</strong></span></div>
    </GlassPanel>)}</div>
    <p className="sc-note">Request counts follow the current filters and date range. Pending Review counts source pending_review only.
      Held funds are the current platform-wide withdrawal reservations, across all dates, excluding transfers.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="sc-toolbar"><label className="sc-search"><Search size={18} aria-hidden/>
        <input aria-label="Search withdrawals" placeholder="Withdrawal, client or account reference" value={term} onChange={e=>setTerm(e.target.value)}/>
        {term && <button aria-label="Clear search" onClick={()=>setTerm('')}>×</button>}</label>
        <button className="sc-button" onClick={e=>{e.currentTarget.focus();setFilters(true)}}><Filter size={16}/> Filters{keys.length?' ('+keys.length+')':''}</button>
        <label className="sc-sort">Sort<select value={(query.sort??'created')+':'+(query.direction??'desc')} onChange={e=>{
          const [sort,direction]=e.target.value.split(':');update({...query,sort:sort as WithdrawalQuery['sort'],direction:direction as WithdrawalQuery['direction'],page:1})}}>
          {(['created','reference','client','amount','status'] as const).flatMap(s=>(['asc','desc'] as const).map(d=><option key={s+d} value={s+':'+d}>{title(s)} · {d==='asc'?'Ascending':'Descending'}</option>))}</select></label>
      </div>
      {!!keys.length && <div className="sc-chips">{keys.map(k=><button key={k} onClick={()=>update({...query,[k]:undefined,page:1})}>{String(query[k])} ×</button>)}<button onClick={reset}>Clear all</button></div>}
      {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:<>
        <p className="sc-count" aria-live="polite">{data!.total} {data!.total===1?'request':'requests'} found</p>
        {!data!.items.length?<div className="sc-empty"><h3>{term||keys.length?'No matching withdrawals':'No withdrawal requests yet'}</h3>
          <p>{term||keys.length?'Try another search or clear filters.':'Submitted client withdrawals will appear here.'}</p>
          {(!!term||!!keys.length) && <button className="sc-button" onClick={reset}>Clear filters</button>}</div>:
          <div className="sc-table-scroll"><table className="sc-table deposit-table"><thead><tr>
            {['Withdrawal reference','Client','Trading account','Payout method','Requested amount','Status','Reservation','Created','Actions'].map(h=><th key={h} scope="col">{h}</th>)}
          </tr></thead><tbody>{data!.items.map(r=><tr key={r.id}>
            <td data-label="Withdrawal"><SiteLink href={withdrawalPath(r.id)} onClick={remember}>{r.id}</SiteLink></td>
            <td data-label="Client">{r.clientName}<small>{r.clientReference}</small></td><td data-label="Trading account">{r.accountReference}</td>
            <td data-label="Payout method">{r.methodLabel}</td><td data-label="Requested amount">{money(r.amounts.requested)} {r.amounts.requested.currency}</td>
            <td data-label="Status"><Status status={r.status}/></td><td data-label="Reservation"><Reservation state={r.reservation.state}/></td>
            <td data-label="Created">{transactionDate(r.createdAt)}</td>
            <td data-label="Actions"><SiteLink className="deposit-view" aria-label={'View withdrawal '+r.id} href={withdrawalPath(r.id)} onClick={remember}>View <ArrowRight size={14}/></SiteLink></td>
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

function ReviewDialog({service,row,outcome,close}:{service:Service;row:WithdrawalRow;outcome:WithdrawalReview['outcome'];close:()=>void}) {
  const [reason,setReason]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false)
  const [operationId]=useState(()=>crypto.randomUUID()),lock=useRef(false)
  async function submit() {
    if(lock.current || !row.review) return
    lock.current=true;setBusy(true);setError('')
    try {
      await service.submitReview({withdrawalId:row.id,operationId,expectedVersion:row.review.version,
        sourceRevision:row.review.revision,outcome,reason},new AbortController().signal)
      setSaved(true)
    } catch(e) {setError(e instanceof Error?e.message:'Review could not be saved.')}
    finally {lock.current=false;setBusy(false)}
  }
  return <Modal className="sc-management-dialog approval-dialog" onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{saved?'Review recorded':'Confirm withdrawal review'}</h2>
    {saved?<div role="status"><p>Review metadata saved. The withdrawal, reservation and account funds remain unchanged.</p><button onClick={close}>Done</button></div>:
      <><Fields items={[['Withdrawal reference',row.id],['Client reference',row.clientReference],
        ['Requested amount',money(row.amounts.requested)+' '+row.amounts.requested.currency],['Source status',withdrawalLabels[row.status]],
        ['Current review',row.review?reviews[row.review.reviewStatus]:'Unavailable'],['Reservation',title(row.reservation.state)],
        ['Proposed outcome',reviews[outcome]]]}/>
        <p className="sc-note">Simulated review only. No payout is executed, source status changed, or funds released or consumed.</p>
        <label>{outcome==='rejected'?'Required rejection reason':'Review reason (optional)'}
          <textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Do not enter payout credentials"/></label>
        {error && <p role="alert">{error}</p>}
        <div className="sc-actions"><button disabled={busy} onClick={close}>Cancel</button>
          <button className="portal-primary" disabled={busy || outcome==='rejected' && reason.trim().length<3} onClick={()=>void submit()}>{busy?'Saving…':'Confirm decision'}</button></div></>}
  </Modal>
}
const tabs=['Overview','Amount Breakdown','Reservation Details','Payout Method','Lifecycle Timeline','Administrative Review'] as const
export function WithdrawalDetails({id,service,session,revision}:{id:string;service:Service;session:PortalSession;revision:number}) {
  const [tab,setTab]=useState(0),[review,setReview]=useState<{outcome:WithdrawalReview['outcome'];row:WithdrawalRow}|null>(null)
  const trigger=useRef<HTMLElement|null>(null)
  useLayoutEffect(()=>{if(!review && trigger.current) {
    if(trigger.current.isConnected) trigger.current.focus()
    else document.getElementById('withdrawal-tab-5')?.focus()
    trigger.current=null
  }},[review])
  const load=useCallback((signal:AbortSignal)=>service.getWithdrawal(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  const row=resource.state.status==='success'?resource.state.data:null
  const canHistory=hasPermission(session,'withdrawals:history:view')
  const canReview=hasPermission(session,'withdrawals:review') && hasPermission(session,'approvals:review')
  const sectionLoad=useCallback(async(signal:AbortSignal)=>{
    if(tab===2) return {kind:'reservation' as const,data:await service.getReservation(id,signal)}
    if(tab===3) return {kind:'method' as const,data:await service.getMethod(id,signal)}
    if(tab===4 && canHistory) return {kind:'timeline' as const,data:await service.getTimeline(id,signal)}
    if(tab===5 && canHistory) return {kind:'history' as const,data:await service.getReviewHistory(id,signal)}
    return null
  },[service,id,tab,canHistory])
  const section=usePortalResource(sectionLoad,revision,true)
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  const visible=tabs.map((name,i)=>({name,i})).filter(t=>t.i<4 || canHistory || t.i===5 && canReview)
  const fmt=(m:WithdrawalRow['amounts']['requested']|null)=>m?money(m)+' '+m.currency:'Not configured'
  return <section className="sc-page deposit-admin withdrawal-admin">
    <SiteLink className="sc-back" href="/super-admin/withdrawals"><ArrowLeft size={16}/> Back to Withdrawals</SiteLink>
    <p className="sc-crumb">Platform / Withdrawals / Request details</p>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:!row?
      <GlassPanel className="sc-section" interactive={false}><h2>Withdrawal unavailable</h2><p>This reference could not be resolved.</p></GlassPanel>:<>
      <GlassPanel className="sc-client-header" interactive={false}><span className="deposit-icon"><Banknote size={24}/></span>
        <div><h2>{row.id}</h2><p>{row.clientName} · {row.clientReference} · {row.accountReference}</p>
          <p>{fmt(row.amounts.requested)} · {transactionDate(row.createdAt)}</p></div>
        <Status status={row.status}/><Reservation state={row.reservation.state}/></GlassPanel>
      <div className="sc-tabs" role="tablist" aria-label="Withdrawal sections">{visible.map(({name,i},index)=>
        <button key={i} id={'withdrawal-tab-'+i} role="tab" aria-selected={tab===i} aria-controls="withdrawal-panel" tabIndex={tab===i?0:-1}
          onClick={()=>setTab(i)} onKeyDown={e=>{
            if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
            e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?visible.length-1:(index+(e.key==='ArrowRight'?1:-1)+visible.length)%visible.length
            setTab(visible[n].i);document.getElementById('withdrawal-tab-'+visible[n].i)?.focus()
          }}>{name}</button>)}</div>
      <GlassPanel className="sc-section" interactive={false}><div role="tabpanel" id="withdrawal-panel" aria-labelledby={'withdrawal-tab-'+tab} tabIndex={0}>
        <h3>{tabs[tab]}</h3>
        {tab===0?<><Fields items={[['Withdrawal reference',row.id],['Client',row.clientName],['Client reference',row.clientReference],
          ['Trading account',row.accountReference],['Payout method',row.methodLabel],['Source status',withdrawalLabels[row.status]],
          ['Reservation state',title(row.reservation.state)],['Created',transactionDate(row.createdAt)]]}/>
          <div className="sc-actions"><SiteLink className="sc-button" href={'/super-admin/users/'+encodeURIComponent(row.clientId)}>View client <ArrowRight size={16}/></SiteLink>
            <SiteLink className="sc-button" href={'/super-admin/trading-accounts/'+encodeURIComponent(row.accountId)}>View trading account <ArrowRight size={16}/></SiteLink>
            {row.review && <SiteLink className="sc-button" href={approvalPath(row.review.id)}>Open Approval Center <ArrowRight size={16}/></SiteLink>}</div></>:
          tab===1?<><Fields items={([['Requested amount',row.amounts.requested],['Provider fee',row.amounts.providerFee],
            ['Brokerage fee',row.amounts.brokerageFee],['Total debit',row.amounts.debit],['Expected payout (quoted)',row.amounts.payout]] as const)
            .map(([label,m])=>[label,fmt(m)] as [string,string])}/>
            <p className="sc-note">Amounts are recorded quotes. Expected payout does not confirm payment.</p></>:
          tab===5 && !canHistory?<><Fields items={[['Simulated review',row.review?reviews[row.review.reviewStatus]:'Not in review queue']]}/></>:
          section.state.status!=='success'?<ResourceStatus status={section.state.status} retry={section.retry}/>:
          tab===2 && section.state.data?.kind==='reservation' && section.state.data.data?<>
            <Fields items={[['Withdrawal reservation',title(section.state.data.data.reservation.state)],['Reservation amount',fmt(section.state.data.data.reservation.amount)],
              ['Trading account',row.accountReference],['Account available funds',fmt(section.state.data.data.funds.available)],
              ['Account total held funds',fmt(section.state.data.data.funds.reserved)],['Source status',withdrawalLabels[row.status]]]}/>
            <p className="sc-note">Account total may include internal transfer holds. This withdrawal is {row.reservation.state}.
              Only the shared financial service can release or consume funds.</p></>:
          tab===3 && section.state.data?.kind==='method' && section.state.data.data?<>
            <Fields items={[['Demo method',section.state.data.data.label],['Availability',section.state.data.data.available?'Available in demo':'Unavailable'],
              ['Supported currencies',section.state.data.data.currencies.join(', ')],['Safe destination',section.state.data.data.destination??'Unavailable'],
              ['Current fee treatment',section.state.data.data.treatment?title(section.state.data.data.treatment):'Not configured']]}/>
            <p className="sc-note">Sample destination only. No payment provider is connected.</p></>:
          tab===4 && section.state.data?.kind==='timeline'?section.state.data.data.length?<ol className="sc-timeline">
            {section.state.data.data.map((e,i)=><li key={i}><strong>{withdrawalLabels[e.status]}</strong><time>{transactionDate(e.at)}</time></li>)}</ol>:<p>No source events recorded.</p>:
          tab===5?<><p>Simulated review {' '}{row.review?
            <span className={'sa-badge withdrawal-status withdrawal-status--'+row.review.reviewStatus}>{reviews[row.review.reviewStatus]}</span>:'Not in review queue'}</p>
            <p className="sc-note">Review outcomes do not change the source status or reservation.</p>
            {canReview && row.status==='pending_review' && row.review?.reviewStatus==='pending' && <div className="sc-actions">
              <button className="sc-button" onClick={e=>{trigger.current=e.currentTarget;e.currentTarget.focus();setReview({outcome:'approved_for_followup',row})}}>Approve for follow-up</button>
              <button className="sc-button" onClick={e=>{trigger.current=e.currentTarget;e.currentTarget.focus();setReview({outcome:'rejected',row})}}>Reject review</button></div>}
            {section.state.data?.kind==='history' && (section.state.data.data.length?section.state.data.data.map(e=><div className="sc-record" key={e.id}>
              <strong>{reviews[e.next]}</strong><p>{transactionDate(e.at)} · {e.actor}</p>{e.reason && <p>{e.reason}</p>}</div>):<p>No review decisions recorded.</p>)}
          </>:<p>Information unavailable.</p>}
      </div></GlassPanel>
      {review && <ReviewDialog service={service} row={review.row} outcome={review.outcome} close={()=>setReview(null)}/>}
    </>}
  </section>
}
