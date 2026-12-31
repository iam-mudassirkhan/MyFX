import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Download, Filter, Search, Wallet } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalSession } from '../domain'
import type { HistoryStatus, HistoryType } from '../transactionDomain'
import { historyStatuses, historyStatusLabel } from '../mockHistory'
import { money, transactionDate } from '../format'
import { hasPermission } from '../permissions'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { downloadReport } from '../reports/export'
import { boundaries, periodFor } from './analytics'
import { financialRowDate, type createFinancialOversight, type FinancialQuery } from './financialOversight'
import { initialFinancialNavigation, type FinancialNavigation } from './financialNavigation'
import './clients.css'
import './depositManagement.css'
import './financialOversight.css'

type Service=ReturnType<typeof createFinancialOversight>
type Summary=Awaited<ReturnType<Service['summary']>>
const fmt=(m:{minor:number;currency:'USD'}|null)=>m?money(m)+' '+m.currency:'Unavailable'
const path=(id:string)=>'/super-admin/financial-oversight/'+encodeURIComponent(id)
function Badge({status}:{status:HistoryStatus}) {
  return <span className={'sa-badge '+(status==='completed'?'positive':['failed','rejected','cancelled','expired'].includes(status)?'negative':'limited')}>{historyStatusLabel(status)}</span>
}
function Fields({items}:{items:[string,string][]}) {
  return <dl className="sc-fields">{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function PagedItems<T>({items,render}:{items:T[];render:(page:T[])=>React.ReactNode}) {
  const [page,setPage]=useState(1),pages=Math.max(1,Math.ceil(items.length/25)),current=Math.min(page,pages)
  return <>{render(items.slice((current-1)*25,current*25))}{pages>1 && <div className="sc-pagination">
    <span>Page {current} of {pages}</span><button disabled={current===1} onClick={()=>setPage(current-1)}>Previous</button>
    <button disabled={current===pages} onClick={()=>setPage(current+1)}>Next</button></div>}</>
}
function FinancialChart({summary,mode}:{summary:Summary;mode:'funding'|'net'|'transfers'}) {
  const svg=useRef<SVGSVGElement>(null),[width,setWidth]=useState(660)
  useEffect(()=>{
    const element=svg.current
    if(!element) return
    const resize=()=>setWidth(Math.max(260,Math.round(element.getBoundingClientRect().width)))
    resize()
    const observer=new ResizeObserver(resize)
    observer.observe(element)
    return ()=>observer.disconnect()
  },[summary])
  const points=summary.trends
  const max=Math.max(1,...points.flatMap(p=>mode==='funding'?[p.deposits,p.withdrawals]:[Math.abs(mode==='net'?p.net:p.transfers)]))
  const hasValues=points.some(p=>mode==='funding'?p.deposits!==0 || p.withdrawals!==0:mode==='net'?p.net!==0:p.transfers!==0)
  const left=55,right=width-10,step=(right-left)/Math.max(1,points.length)
    const label=mode==='funding'?'Completed deposits and withdrawals':mode==='net'?'Net external funding':'Completed internal transfers'
    const zero=mode==='net'?90:155,scale=mode==='net'?72:130
    return <GlassPanel className="fo-chart sc-section" interactive={false}><h3>{label}</h3><p>USD · Completion date (UTC)</p>
      {!hasValues?<p className="fo-empty">No verified completed activity in this period.</p>:
        <><svg ref={svg} viewBox={`0 0 ${width} 190`} role="img" aria-label={label+' in USD. Exact daily values follow in the data table.'}>
          {[0,.5,1].map(n=><g key={n}><line x1={left} x2={right} y1={zero-n*scale} y2={zero-n*scale} stroke="#ffffff25"/>
            <text x={left-5} y={zero-n*scale+4} textAnchor="end" fill="#c9c9d0" fontSize="11">{(n*max/100).toLocaleString('en-US',{notation:'compact',maximumFractionDigits:2})}</text></g>)}
          {mode==='net' && <text x={left-5} y="165" textAnchor="end" fill="#c9c9d0" fontSize="11">−{(max/100).toLocaleString('en-US',{notation:'compact',maximumFractionDigits:2})}</text>}
          {points.map((p,i)=>{
            const w=Math.max(1,Math.min(48,step*.72)),x=left+i*step+(step-w)/2
            return <g key={p.date}><title>{p.date+' · '+(mode==='funding'?'Deposits '+fmt({minor:p.deposits,currency:'USD'})+', withdrawals '+fmt({minor:p.withdrawals,currency:'USD'}):fmt({minor:mode==='net'?p.net:p.transfers,currency:'USD'}))}</title>
              {mode==='funding'?<><rect x={x} y={zero-p.deposits/max*scale} width={w/2} height={p.deposits/max*scale} fill="#f32c48"/>
                <rect x={x+w/2} y={zero-p.withdrawals/max*scale} width={w/2} height={p.withdrawals/max*scale} fill="#e0a454"/></>:
                <rect x={x} y={zero-Math.max(0,mode==='net'?p.net:p.transfers)/max*scale} width={w}
                  height={Math.abs(mode==='net'?p.net:p.transfers)/max*scale} fill={mode==='net' && p.net<0?'#e0a454':'#f32c48'}/>}</g>
          })}
          <text x={left} y="185" fill="#c9c9d0" fontSize="11">{points[0].date}</text>
          {points.length>1 && <text x={right} y="185" textAnchor="end" fill="#c9c9d0" fontSize="11">{points.at(-1)!.date}</text>}
        </svg><details><summary>Daily values</summary><div className="fo-data"><table><thead><tr><th>UTC date</th><th>Deposits</th><th>Withdrawals</th><th>Net</th><th>Transfers</th></tr></thead>
          <tbody>{points.map(p=><tr key={p.date}><td>{p.date}</td>{[p.deposits,p.withdrawals,p.net,p.transfers].map((v,i)=><td key={i}>{fmt({minor:v,currency:'USD'})}</td>)}</tr>)}</tbody></table></div></details></>}
      {mode==='funding' && <p className="fo-legend"><span>● Deposits</span> <span>● Withdrawals</span></p>}
    </GlassPanel>
}
function Charts({summary}:{summary:Summary}) {
  return <div className="fo-charts">{(['funding','net','transfers'] as const).map(mode=><FinancialChart key={mode} summary={summary} mode={mode}/>)}</div>
}
function FilterDialog({query,apply,close}:{query:FinancialQuery;apply:(q:FinancialQuery)=>void;close:()=>void}) {
  const [q,set]=useState(query),[error,setError]=useState('')
  const patch=(p:Partial<FinancialQuery>)=>set(v=>({...v,...p}))
  return <Modal drawer className="sc-filter-drawer" onClose={close}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Financial filters</h2>
    <form onSubmit={e=>{e.preventDefault();try {boundaries(q);apply({...q,page:1});close()} catch {setError('Choose 1–366 UTC days in chronological order.')}}}>
      <label>From UTC<input type="date" required value={q.from} onChange={e=>patch({from:e.target.value})}/></label>
      <label>To UTC<input type="date" required value={q.to} onChange={e=>patch({to:e.target.value})}/></label>
      <label>Transaction type<select value={q.type??''} onChange={e=>patch({type:e.target.value as HistoryType|''})}>
        <option value="">All types</option>{['deposit','withdrawal','transfer'].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
      <label>Source status<select value={q.status??''} onChange={e=>patch({status:e.target.value as HistoryStatus|''})}>
        <option value="">All statuses</option>{historyStatuses.map(v=><option key={v} value={v}>{historyStatusLabel(v)}</option>)}</select></label>
      <label>Client reference<input value={q.client??''} onChange={e=>patch({client:e.target.value.trim()})}/></label>
      <label>Account reference<input value={q.account??''} onChange={e=>patch({account:e.target.value.trim()})}/></label>
      {error && <p role="alert">{error}</p>}
      <div className="sc-actions"><button type="button" onClick={()=>set({...initialFinancialNavigation().query})}>Reset filters</button>
        <button className="portal-primary">Apply filters</button></div>
    </form>
  </Modal>
}
function ExportDialog({service,query,count,close}:{service:Service;query:FinancialQuery;count:number;close:()=>void}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false)
  async function save() {
    if(busy) return
    setBusy(true)
    try {
      const result=await service.exportRows(query,new AbortController().signal)
      downloadReport(new Blob([result.csv],{type:'text/csv;charset=utf-8'}),{type:'transactions',from:query.from,to:query.to},'csv')
      setDone(true)
    } catch(e) {setError(e instanceof Error?e.message:'Export unavailable.')} finally {setBusy(false)}
  }
  return <Modal className="sc-management-dialog" onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Export financial activity</h2>
    {done?<><p role="status">CSV prepared.</p><button onClick={close}>Done</button></>:<>
      <Fields items={[['Period',query.from+' to '+query.to+' UTC'],['Matching records',String(count)],
        ['Filters',JSON.stringify({type:query.type,status:query.status,client:query.client,account:query.account,search:query.search})]]}/>
      <p>Includes references, type, environment, requested minor units, currency, status and date. Simulated metadata only.</p>
      {error && <p role="alert">{error}</p>}
      <div className="sc-actions"><button onClick={close} disabled={busy}>Cancel</button>
        <button className="portal-primary" onClick={()=>void save()} disabled={busy}>Download CSV</button></div></>}
  </Modal>
}
export function FinancialDirectory({service,session,revision,navigation,setNavigation}:{service:Service;session:PortalSession;revision:number
  navigation:FinancialNavigation;setNavigation:React.Dispatch<React.SetStateAction<FinancialNavigation>>}) {
  const {query,section}=navigation
  const [term,setTerm]=useState(query.search??''),[filters,setFilters]=useState(false),[exportOpen,setExport]=useState(false)
  useEffect(()=>{const timer=setTimeout(()=>setNavigation(n=>n.query.search===term?n:{...n,query:{...n.query,search:term,page:1}}),250)
    return ()=>clearTimeout(timer)},[term,setNavigation])
  const load=useCallback((signal:AbortSignal)=>service.dashboard(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true),data=resource.state.status==='success'?resource.state.data:null
  const update=(q:FinancialQuery)=>setNavigation(n=>({...n,query:q}))
  function range(value:string) {
    if(value==='custom') {setFilters(true);return}
    update({...query,...periodFor(value as '1D'|'7D'|'1M'|'3M'|'YTD'),page:1})
  }
  const cards=data?[
    ['Completed Deposits',fmt(data.summary.deposits)],['Completed Withdrawals',fmt(data.summary.withdrawals)],
    ['Net External Funding',fmt(data.summary.net)],['Held Withdrawal Funds',fmt(data.summary.held)],
    ['Internal Transfers',String(data.summary.transferCount)+' completed'],['Reconciliation Required',String(data.summary.reconciliation)]
  ]:[]
  return <section className="sc-page deposit-admin financial-oversight">
    <div className="sc-heading"><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Platform dashboard</SiteLink> / Financial Oversight</p>
      <h2>Financial Oversight</h2><p>Monitor funding activity, withdrawal reservations, internal transfers and reconciliation indicators.</p></div>
    <div className="fo-range"><label>Period<select aria-label="Financial date range" value={query.from+'|'+query.to} onChange={e=>range(e.target.value)}>
      <option value={query.from+'|'+query.to}>{query.from} – {query.to} UTC</option>
      {([['1D','Today'],['7D','Last 7 days'],['1M','Last 30 days'],['3M','Last 90 days'],['YTD','This year']] as const).map(([k,v])=>
        <option key={k} value={k}>{v}</option>)}<option value="custom">Custom range</option></select></label>
      <button className="sc-button" onClick={()=>setFilters(true)}><Filter size={16}/> Filters</button></div>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:data && <>
      <div className="sc-metrics fo-metrics">{cards.map(([label,value])=><GlassPanel key={label} className="sc-metric" interactive={false}>
        <div className="deposit-metric"><Wallet size={20} aria-hidden/><span><small>{label}</small><strong>{value}</strong></span></div></GlassPanel>)}</div>
      <p className="sc-note">Live accounts only for KPIs. Funding uses recorded completion dates and excludes fees and legacy samples.
        Holds and reconciliation-required counts are current across all dates. {data.summary.uncovered} completed records lack coverage.</p>
      <Charts summary={data.summary}/>
      <div className="sc-tabs" role="group" aria-label="Financial views">{(['activity','reservations','reconciliation'] as const).map(s=>
        <button key={s} aria-pressed={section===s} onClick={()=>setNavigation(n=>({...n,section:s}))}>{s[0].toUpperCase()+s.slice(1)}</button>)}</div>
      {section==='activity'?<GlassPanel className="sc-table-panel" interactive={false}>
        <div className="sc-toolbar"><label className="sc-search"><Search size={18}/><input aria-label="Search financial activity" placeholder="Reference, client or account" value={term} onChange={e=>setTerm(e.target.value)}/>
          {term && <button aria-label="Clear search" onClick={()=>setTerm('')}>×</button>}</label>
          <label>Sort<select value={(query.sort??'date')+':'+(query.direction??'desc')} onChange={e=>{const [sort,direction]=e.target.value.split(':');update({...query,sort:sort as FinancialQuery['sort'],direction:direction as FinancialQuery['direction'],page:1})}}>
            {(['date','reference','amount','status'] as const).flatMap(s=>(['asc','desc'] as const).map(d=><option key={s+d} value={s+':'+d}>{s} · {d}</option>))}</select></label>
          {hasPermission(session,'financial-oversight:export') && <button className="sc-button" onClick={()=>setExport(true)}><Download size={16}/> Export CSV</button>}</div>
        {(query.type || query.status || query.client || query.account || query.search) && <button className="sc-button" onClick={()=>{setTerm('');update({from:query.from,to:query.to})}}>Clear filters</button>}
        <p className="sc-count" aria-live="polite">{data.total} {data.total===1?'record':'records'} found</p>
        {!data.items.length?<div className="sc-empty"><h3>No matching financial activity</h3><p>Try a wider period or clear filters.</p></div>:
          <div className="sc-table-scroll"><table className="sc-table deposit-table"><thead><tr>{['Reference','Client','Account','Type','Requested','Status','Date UTC','Actions'].map(v=><th key={v}>{v}</th>)}</tr></thead>
            <tbody>{data.items.map(r=><tr key={r.id}><td data-label="Reference"><SiteLink href={path(r.id)}>{r.id}</SiteLink></td>
              <td data-label="Client">{r.clientReference}</td><td data-label="Account">{r.accountReference}<small>{r.environment}</small></td>
              <td data-label="Type">{r.type}</td><td data-label="Requested">{fmt(r.requested)}</td><td data-label="Status"><Badge status={r.status}/></td>
              <td data-label="Date">{transactionDate(financialRowDate(r))}</td><td data-label="Actions"><SiteLink aria-label={'View transaction '+r.id} href={path(r.id)}>View <ArrowRight size={14}/></SiteLink></td>
            </tr>)}</tbody></table></div>}
        <div className="sc-pagination"><span>Page {data.page} of {data.pages}</span><label>Rows<select value={query.size??10} onChange={e=>update({...query,size:Number(e.target.value),page:1})}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={data.page===1} onClick={()=>update({...query,page:data.page-1})}>Previous</button>
          <button disabled={data.page===data.pages} onClick={()=>update({...query,page:data.page+1})}>Next</button></div>
      </GlassPanel>:section==='reservations'?<GlassPanel className="sc-section" interactive={false}><h3>Reservation overview</h3>
        <p>Current source-derived states across all dates. Account availability includes withdrawal and transfer holds.</p>
        <PagedItems items={data.reservations} render={items=><div className="fo-data"><table><thead><tr>{['Reference','Client','Account','Type','State','Amount','Account available'].map(v=><th key={v}>{v}</th>)}</tr></thead>
          <tbody>{items.map(r=><tr key={r.id}><td><SiteLink href={path(r.id)}>{r.id}</SiteLink></td><td>{r.clientReference}</td>
            <td>{r.accountReference}</td><td>{r.type}</td><td>{r.state}</td><td>{fmt(r.amount)}</td><td>{fmt(r.available)}</td></tr>)}</tbody></table></div>}/>
        {!data.reservations.length && <p>No reservations recorded.</p>}</GlassPanel>:
        <GlassPanel className="sc-section" interactive={false}><h3>Simulated consistency checks</h3>
          <p>Source status and recorded movement checks only. Provider settlement verification is unavailable.</p>
          {!data.reconciliation.length?<p>No observations in the selected period.</p>:<PagedItems items={data.reconciliation} render={items=>items.map(r=><div className="sc-record" key={r.id}>
            <SiteLink href={path(r.id)}>{r.id}</SiteLink>{r.observations.map(o=><p key={o}>{o}</p>)}</div>)}/>}</GlassPanel>}
    </>}
    {filters && <FilterDialog query={query} apply={update} close={()=>setFilters(false)}/>}
    {exportOpen && data && <ExportDialog service={service} query={query} count={data.total} close={()=>setExport(false)}/>}
  </section>
}

export function FinancialDetails({id,service,revision}:{id:string;service:Service;revision:number}) {
  const load=useCallback((signal:AbortSignal)=>service.detail(id,signal),[service,id])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  return <section className="sc-page deposit-admin financial-oversight">
    <SiteLink className="sc-back" href="/super-admin/financial-oversight"><ArrowLeft size={16}/> Back to Financial Oversight</SiteLink>
    <p className="sc-crumb">Platform / Financial Oversight / Transaction details</p>
    {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:!data?
      <GlassPanel className="sc-section" interactive={false}><h2>Transaction unavailable</h2><p>This reference could not be resolved.</p></GlassPanel>:<>
      <GlassPanel className="sc-client-header" interactive={false}><div><h2>{data.row.id}</h2>
        <p>{data.row.type} · {data.row.clientReference} · {data.row.accountReference}</p></div><Badge status={data.row.status}/></GlassPanel>
      <GlassPanel className="sc-section" interactive={false}><h3>Transaction overview</h3>
        <Fields items={[['Reference',data.row.id],['Client reference',data.row.clientReference],['Account',data.row.accountReference],
          ['Destination account',data.row.destinationReference??'Not recorded'],['Environment',data.row.environment],['Type',data.row.type],
          ['Requested',fmt(data.row.requested)],['Recorded fees',fmt(data.row.fee)],['Debit',fmt(data.row.debit)],
          ['Credit',fmt(data.row.credit)],['Payout',fmt(data.row.payout)],['Created UTC',transactionDate(data.row.createdAt)],
          ['Completion UTC',data.row.completedAt?transactionDate(data.row.completedAt):'Unavailable'],
          ['Reservation',data.row.reservation?.state??'Not applicable'],['Simulated review',data.review??'Not recorded']]}/>
        <div className="sc-actions"><SiteLink className="sc-button" href={'/super-admin/users/'+encodeURIComponent(data.row.clientId)}>View client</SiteLink>
          <SiteLink className="sc-button" href={'/super-admin/trading-accounts/'+encodeURIComponent(data.row.accountId)}>View account</SiteLink>
          {!data.row.legacy && data.row.type!=='transfer' && <SiteLink className="sc-button" href={'/super-admin/'+(data.row.type==='deposit'?'deposits':'withdrawals')+'/'+encodeURIComponent(data.row.id)}>View source request</SiteLink>}</div>
      </GlassPanel>
      <GlassPanel className="sc-section" interactive={false}><h3>Recorded lifecycle</h3>
        {data.history.length?<ol className="sc-timeline">{data.history.map((e,i)=><li key={i}><strong>{historyStatusLabel(e.status)}</strong><time>{transactionDate(e.at)}</time></li>)}</ol>:<p>No events recorded.</p>}
        {data.row.observations.map(o=><p key={o} className="sc-note">{o}</p>)}
      </GlassPanel>
    </>}
  </section>
}
