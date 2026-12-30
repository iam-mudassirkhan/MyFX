import { useCallback, useEffect, useLayoutEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Banknote, ChartNoAxesCombined, Copy, FileClock, Filter, FlaskConical, Layers, MoreHorizontal, Search, ShieldAlert } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import type { PortalSession } from '../domain'
import type { HistoryQuery } from '../transactionDomain'
import { historyStatuses, historyStatusLabel } from '../mockHistory'
import { hasPermission } from '../permissions'
import { money, transactionDate } from '../format'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import { approvalPath } from './approvalCenter'
import { tradingAccountPath, type createTradingManagement, type TradingQuery, type TradingRow, type OversightAction, type OversightState } from './tradingManagement'
import './clients.css'
import './tradingAccounts.css'
import { initialTradingNavigation, type TradingNavigation } from './tradingNavigation'

type Service = ReturnType<typeof createTradingManagement>

const statuses = ['active','pending','inactive','restricted'] as const
const actionLabels:Record<OversightAction,string> = {flag:'Flag for review',clear:'Clear review flag',note:'Add administrative note',
  'restriction-request':'Record restriction request','suspension-request':'Record suspension request'}
const label = (s:string) => s.charAt(0).toUpperCase()+s.slice(1).replaceAll('_',' ')
const date = (s?:string) => s ? transactionDate(s) : 'Unavailable'
const clientPath = (id:string) => '/super-admin/users/'+encodeURIComponent(id)
function Badge({value}:{value:string}) {
  return <span className={'sa-badge '+(value==='active'?'positive':value==='restricted'?'negative':'limited')}>{label(value)}</span>
}
function Environment({kind}:{kind:TradingRow['account']['kind']}) {
  return <span className={'ta-env '+kind}>{kind==='live'?'Live':'Demo'}</span>
}
function Filters({query,types,apply,close}:{query:TradingQuery;types:string[];apply:(q:TradingQuery)=>void;close:()=>void}) {
  const [draft,setDraft]=useState(query)
  const patch=(v:TradingQuery)=>setDraft(q=>({...q,...v}))
  const invalid=!!draft.from && !!draft.to && draft.from>draft.to
  return <Modal drawer className="sc-filter-drawer" onClose={close}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Advanced filters</h2>
    <form onSubmit={e=>{e.preventDefault();if(!invalid){apply(draft);close()}}}>
      <label>Environment<select value={draft.kind??''} onChange={e=>patch({kind:e.target.value as TradingQuery['kind']})}>
        <option value="">All environments</option><option value="live">Live</option><option value="demo">Demo</option></select></label>
      <label>Account status<select value={draft.status??''} onChange={e=>patch({status:e.target.value as TradingQuery['status']})}>
        <option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label>
      <label>Account type<select value={draft.type??''} onChange={e=>patch({type:e.target.value})}>
        <option value="">All types</option>{types.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Client reference<input value={draft.owner??''} onChange={e=>patch({owner:e.target.value.trim()})}/></label>
      <label>Platform<select value={draft.platform??''} onChange={e=>patch({platform:e.target.value})}>
        <option value="">All platforms</option><option>MT5</option><option>WebTrader</option></select></label>
      <label>Created from<input type="date" value={draft.from??''} onChange={e=>patch({from:e.target.value})}/></label>
      <label>Created to<input type="date" value={draft.to??''} onChange={e=>patch({to:e.target.value})}/></label>
      <label className="ta-check"><input type="checkbox" checked={!!draft.pending} onChange={e=>patch({pending:e.target.checked})}/> Pending account requests only</label>
      {invalid && <p role="alert">The end date must follow the start date.</p>}
      <div className="sc-actions"><button type="button" onClick={()=>setDraft({search:query.search})}>Reset filters</button>
        <button className="portal-primary" disabled={invalid}>Apply filters</button></div>
    </form>
  </Modal>
}
function AccountMenu({row,remember,session}:{row:TradingRow;remember:()=>void;session:PortalSession}) {
  const [open,setOpen]=useState(false),[message,setMessage]=useState('')
  const path=tradingAccountPath(row.account.id)
  return <>
    <button className="sc-button ta-more" aria-label={'Actions for '+row.account.reference} onClick={()=>{setMessage('');setOpen(true)}}><MoreHorizontal size={18}/></button>
    {open && <Modal onClose={()=>setOpen(false)}>
      <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Account actions</h2><p>{row.account.reference} · {row.owner.name}</p>
      <div className="ta-menu">
        <SiteLink href={path} onClick={()=>{remember();setOpen(false)}}><ArrowRight size={16}/> View account</SiteLink>
        <button onClick={async()=>{try {await navigator.clipboard.writeText(row.account.reference);setMessage('Reference copied.')} catch {setMessage('Copy unavailable in this browser.')}}}><Copy size={16}/> Copy account reference</button>
        <SiteLink href={clientPath(row.owner.id)} onClick={()=>{remember();setOpen(false)}}>View client</SiteLink>
        {hasPermission(session,'trading-accounts:history:view') && <SiteLink href={path+'?tab=transactions'} onClick={()=>{remember();setOpen(false)}}><FileClock size={16}/> Related transactions</SiteLink>}
        {hasPermission(session,'trading-accounts:review') && <SiteLink href={path+'?manage=1'} onClick={()=>{remember();setOpen(false)}}><ShieldAlert size={16}/> Manage account review</SiteLink>}
      </div><p role="status">{message}</p>
    </Modal>}
  </>
}
export function TradingDirectory({service,session,revision,navigation,setNavigation}:{service:Service;session:PortalSession;revision:number;
  navigation:TradingNavigation;setNavigation:Dispatch<SetStateAction<TradingNavigation>>}) {
  const query=navigation.query
  const [term,setTerm]=useState(query.search??''),[filters,setFilters]=useState(false)
  useEffect(()=>{const timer=window.setTimeout(()=>setNavigation(n=>n.query.search===term?n:
    {...n,query:{...n.query,search:term,page:1},scroll:0}),250);return ()=>clearTimeout(timer)},[term,setNavigation])
  const update=(q:TradingQuery)=>setNavigation({query:{...q,page:q.page??1},scroll:0})
  const load=useCallback((signal:AbortSignal)=>service.listAccounts(query,signal),[service,query])
  const resource=usePortalResource(load,revision,true)
  const data=resource.state.status==='success'?resource.state.data:null
  useLayoutEffect(()=>{if(data && navigation.scroll){window.scrollTo({top:navigation.scroll,behavior:'instant'});
    setNavigation(n=>({...n,scroll:0}))}},[data,navigation.scroll,setNavigation])
  const remember=()=>setNavigation(n=>({...n,scroll:window.scrollY}))
  const reset=()=>{setTerm('');update(initialTradingNavigation().query)}
  const keys=(['kind','status','type','owner','platform','from','to','pending'] as const).filter(k=>query[k])
  const cards=[['Total Trading Accounts',data?.summary.total,Layers,{}],['Active Live Accounts',data?.summary.activeLive,ChartNoAxesCombined,{kind:'live',status:'active'}],
    ['Demo Accounts',data?.summary.demo,FlaskConical,{kind:'demo'}],['Pending Account Requests',data?.summary.pending,Banknote,{pending:true}]] as const
  return <section className="sc-page ta-page">
    <div className="sc-heading"><p className="sc-crumb"><SiteLink href="/super-admin/dashboard">Platform dashboard</SiteLink> / Trading Accounts</p>
      <h2>Trading Accounts</h2><p>Monitor client trading accounts, account status, ownership and financial availability across the platform.</p></div>
    <div className="sc-metrics">{cards.map(([name,count,Icon,shortcut])=><GlassPanel key={name} className="sc-metric">
      <button onClick={()=>{setTerm('');update({...shortcut,page:1,size:query.size,sort:query.sort,direction:query.direction})}}>
        <Icon size={22} aria-hidden/><span><small>{name}</small><strong>{count??'—'}</strong></span></button></GlassPanel>)}</div>
    <p className="sc-note">Counts cover distinct shared account records, including pending requests. Active Live excludes Demo and pending accounts. No currencies or environments are combined.</p>
    <GlassPanel className="sc-table-panel" interactive={false}>
      <div className="sc-toolbar">
        <label className="sc-search"><Search size={18} aria-hidden/><input aria-label="Search trading accounts" placeholder="Account, client or type" value={term} onChange={e=>setTerm(e.target.value)}/>
          {term && <button aria-label="Clear search" onClick={()=>setTerm('')}>×</button>}</label>
        <button className="sc-button" onClick={e=>{e.currentTarget.focus();setFilters(true)}}><Filter size={16}/> Filters{keys.length?' ('+keys.length+')':''}</button>
        <label className="sc-sort">Sort<select value={(query.sort??'reference')+':'+(query.direction??'asc')} onChange={e=>{
          const [sort,direction]=e.target.value.split(':');update({...query,sort:sort as TradingQuery['sort'],direction:direction as TradingQuery['direction'],page:1})}}>
          {(['reference','owner','created','status'] as const).flatMap(s=>(['asc','desc'] as const).map(d=>
            <option key={s+d} value={s+':'+d}>{label(s)} · {d==='asc'?'Ascending':'Descending'}</option>))}</select></label>
      </div>
      {!!keys.length && <div className="sc-chips">{keys.map(k=><button key={k} onClick={()=>update({...query,[k]:undefined,page:1})}>{k==='pending'?'Pending requests':String(query[k])} ×</button>)}
        <button onClick={reset}>Clear all</button></div>}
      {resource.state.status!=='success'?<ResourceStatus status={resource.state.status} retry={resource.retry}/>:<>
        <div className="sc-count" aria-live="polite">{data!.total} accounts found</div>
        {!data!.items.length?<div className="sc-empty"><h3>No matching accounts</h3><p>Try another search or clear your filters.</p><button className="sc-button" onClick={reset}>Clear filters</button></div>:
          <div className="ta-table-wrap"><table className="sc-table ta-table"><thead><tr>
            {['Account reference','Client','Type','Environment','Platform','Balance','Status','Created','Actions'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
            <tbody>{data!.items.map(row=><tr key={row.account.id}>
              <td data-label="Account"><SiteLink href={tradingAccountPath(row.account.id)} onClick={remember}>{row.account.reference}</SiteLink></td>
              <td data-label="Client"><SiteLink href={clientPath(row.owner.id)} onClick={remember}>{row.owner.name}</SiteLink><small>{row.owner.reference}</small></td>
              <td data-label="Type">{row.account.name}</td><td data-label="Environment"><Environment kind={row.account.kind}/></td>
              <td data-label="Platform">{row.account.platform}</td><td data-label="Balance">{row.request?.status==='pending'?'Not provisioned':money(row.account.balance)+' '+row.account.balance.currency}</td>
              <td data-label="Status"><Badge value={row.account.status}/></td><td data-label="Created">{row.account.createdAt?new Date(row.account.createdAt).toLocaleDateString('en-US',{timeZone:'UTC'}):'Unavailable'}</td>
              <td data-label="Actions"><AccountMenu row={row} remember={remember} session={session}/></td>
            </tr>)}</tbody></table></div>}
        <div className="sc-pagination"><span>Page {data!.page} of {data!.pages} · {data!.total} results</span>
          <label>Rows<select value={query.size??10} onChange={e=>update({...query,size:Number(e.target.value),page:1})}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={data!.page<=1} onClick={()=>update({...query,page:data!.page-1})}>Previous</button>
          <button disabled={data!.page>=data!.pages} onClick={()=>update({...query,page:data!.page+1})}>Next</button></div>
      </>}
    </GlassPanel>
    {filters && <Filters query={query} types={data?.types??[]} apply={q=>update({...q,page:1})} close={()=>setFilters(false)}/>}
  </section>
}
function Fields({items}:{items:[string,string|number][]}) {
  return <dl className="sc-fields">{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function ManagementDialog({service,row,state:latest,session,close}:{service:Service;row:TradingRow;state:OversightState;session:PortalSession;close:(saved?:boolean)=>void}) {
  const [state]=useState(latest)
  const [action,setAction]=useState<OversightAction>(state.flagged?'clear':'flag')
  const [reason,setReason]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[review,setReview]=useState(false)
  const [operationId]=useState(()=>crypto.randomUUID())
  const available=(Object.keys(actionLabels) as OversightAction[]).filter(a=>a==='note' && !hasPermission(session,'trading-accounts:notes:create')?false:a==='flag'?!state.flagged:a==='clear'?state.flagged:
    !['restriction-request','suspension-request'].includes(a)||!state.events.some(e=>e.action===a))
  async function submit() {
    if(busy) return
    setBusy(true);setError('')
    try {await service.manage({operationId,accountId:row.account.id,expectedVersion:state.version,action,reason},new AbortController().signal);close(true)}
    catch(e){setError(e instanceof Error?e.message:'Could not save.');setBusy(false)}
  }
  return <Modal onClose={()=>{if(!busy)close()}}>
    <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{review?'Confirm administrative action':'Manage account review'}</h2>
    <p>{row.account.reference} · {row.owner.reference}</p>
    <p>Current review state · {state.flagged?'Flagged':'Not flagged'}</p>
    <p className="sc-note">Simulated metadata only. This does not change trading access, account status, funds or withdrawal eligibility.</p>
    {review?<><Fields items={[['Proposed action',actionLabels[action]],['Reason',reason]]}/>
      {error && <p role="alert">{error}</p>}<div className="sc-actions"><button disabled={busy} onClick={()=>setReview(false)}>Back</button>
        <button className="portal-primary" disabled={busy} onClick={submit}>{busy?'Saving…':'Confirm action'}</button></div></>:
      <form className="ta-form" onSubmit={e=>{e.preventDefault();setReview(true)}}>
        <label>Action<select value={action} onChange={e=>setAction(e.target.value as OversightAction)}>{available.map(a=><option key={a} value={a}>{actionLabels[a]}</option>)}</select></label>
        <label>Reason<textarea required minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <div className="sc-actions"><button type="button" onClick={()=>close()}>Cancel</button><button className="portal-primary" disabled={reason.trim().length<3}>Review action</button></div>
      </form>}
  </Modal>
}
function Transactions({service,id}:{service:Service;id:string}) {
  const [query,setQuery]=useState<HistoryQuery>({limit:10}),[cursors,setCursors]=useState<(string|undefined)[]>([undefined])
  const load=useCallback((signal:AbortSignal)=>service.getAccountTransactions(id,{...query,cursor:cursors.at(-1)},signal),[service,id,query,cursors])
  const r=usePortalResource(load)
  const change=(q:HistoryQuery)=>{setQuery(q);setCursors([undefined])}
  return <><div className="sc-toolbar">
    <label>Type <select value={query.type??'all'} onChange={e=>change({...query,type:e.target.value as HistoryQuery['type']})}>
      {['all','deposit','withdrawal','transfer'].map(t=><option key={t} value={t}>{label(t)}</option>)}</select></label>
    <label>Status <select value={query.status??'all'} onChange={e=>change({...query,status:e.target.value as HistoryQuery['status']})}>
      <option value="all">All statuses</option>{historyStatuses.map(t=><option key={t} value={t}>{historyStatusLabel(t)}</option>)}</select></label>
    <label>From <input type="date" value={query.from??''} onChange={e=>change({...query,from:e.target.value})}/></label>
    <label>To <input type="date" value={query.to??''} onChange={e=>change({...query,to:e.target.value})}/></label>
  </div>
  {r.state.status!=='success'?<ResourceStatus status={r.state.status} retry={r.retry}/>:<>
    {!r.state.data.items.length?<p>No transactions for this account and filters.</p>:<div className="sc-records">{r.state.data.items.map(t=>
      <details className="sc-record" key={t.id}><summary><strong>{t.id}</strong> · {label(t.type)} · {money(t.amount)} {t.amount.currency} · {label(t.status)}</summary>
        <Fields items={[['Date',date(t.createdAt)],['Account',t.accountReference],['Destination account',t.destinationReference??'—'],['Status',label(t.status)],['Amount',money(t.amount)+' '+t.amount.currency]]}/>
        {t.history.map((h,i)=><p key={i}>{label(h.status)} · {date(h.at)}</p>)}</details>)}</div>}
    <div className="sc-pagination"><span>Page {cursors.length} · {r.state.data.total} transactions</span>
      <button disabled={cursors.length===1} onClick={()=>setCursors(c=>c.slice(0,-1))}>Previous</button>
      <button disabled={!r.state.data.nextCursor} onClick={()=>setCursors(c=>[...c,r.state.status==='success'?r.state.data.nextCursor:undefined])}>Next</button></div>
  </>}</>
}
export function TradingDetails({id,service,session,revision}:{id:string;service:Service;session:PortalSession;revision:number}) {
  const [tab,setTab]=useState(()=>new URLSearchParams(location.search).get('tab')==='transactions' && hasPermission(session,'trading-accounts:history:view')?'transactions':'overview'),[manage,setManage]=useState<OversightState|null>(null),[saved,setSaved]=useState(false)
  const load=useCallback((signal:AbortSignal)=>service.getAccount(id,signal),[service,id])
  const r=usePortalResource(load,revision,true)
  const row=r.state.status==='success'?r.state.data:null
  const canHistory=hasPermission(session,'trading-accounts:history:view'),canManage=hasPermission(session,'trading-accounts:review')
  const loaded=!!row
  const stateLoad=useCallback((signal:AbortSignal)=>canManage && loaded ? service.getManagementState(id,signal):Promise.resolve(null),[service,id,canManage,loaded])
  const state=usePortalResource(stateLoad,revision,true)
  const sectionLoad=useCallback(async(signal:AbortSignal)=>{
    if(!loaded) return null
    if(tab==='financial') return {kind:'financial' as const,data:await service.getAccountFinancialSummary(id,signal)}
    if(tab==='activity') return {kind:'activity' as const,data:await service.getAccountActivity(id,signal)}
    if(tab==='approval') return {kind:'approval' as const,data:await service.getApproval(id,signal)}
    return null
  },[service,id,tab,loaded])
  const section=usePortalResource(sectionLoad,revision,true)
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  const [manageRequested,setManageRequested]=useState(()=>new URLSearchParams(location.search).get('manage')==='1')
  const currentManage=manage ?? (manageRequested && canManage && state.state.status==='success'?state.state.data:null)
  const tabs=[['overview','Overview'],['financial','Financial Summary'],...(canHistory?[['transactions','Transaction History'],['activity','Account Activity']]:[]),
    ...(canManage && canHistory?[['administrative','Administrative History']]:[]),...(row?.request && row.account.kind==='live' && hasPermission(session,'approvals:view')?[['approval','Approval Review']]:[])]
  return <section className="sc-page ta-page">
    <SiteLink className="sc-back" href="/super-admin/trading-accounts"><ArrowLeft size={16}/> Back to Trading Accounts</SiteLink>
    <p className="sc-crumb">Platform / Trading Accounts / Account Details</p>
    {r.state.status!=='success'?<ResourceStatus status={r.state.status} retry={r.retry}/>:!row?<GlassPanel className="sc-section" interactive={false}><h2>Account unavailable</h2><p>This account reference could not be resolved.</p></GlassPanel>:<>
      <GlassPanel className="sc-client-header ta-header" interactive={false}>
        <span className="ta-icon"><Layers size={24}/></span><div><h2>{row.account.reference}</h2><p>{row.account.name} · {row.owner.name} · {row.owner.reference}</p></div>
        <Environment kind={row.account.kind}/><Badge value={row.account.status}/>
        {canManage && state.state.status==='success' && state.state.data && <button className="sc-button" onClick={e=>{e.currentTarget.focus();setSaved(false);setManage(state.state.status==='success'?state.state.data:null)}}><ShieldAlert size={16}/> Manage account</button>}
      </GlassPanel>
      {saved && <p role="status">Administrative action saved.</p>}
      <div className="sc-tabs" role="tablist" aria-label="Account details sections">
        {tabs.map(([key,name],i)=><button key={key} role="tab" id={'ta-tab-'+key} aria-controls="ta-panel" aria-selected={tab===key} tabIndex={tab===key?0:-1}
          onClick={()=>setTab(key)} onKeyDown={e=>{
            if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
            e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
            setTab(tabs[n][0]);document.getElementById('ta-tab-'+tabs[n][0])?.focus()
          }}>{name}</button>)}
      </div>
      <GlassPanel className="sc-section" interactive={false}><div id="ta-panel" role="tabpanel" aria-labelledby={'ta-tab-'+tab} tabIndex={0}>
        <h3>{tabs.find(t=>t[0]===tab)?.[1]}</h3>
        {tab==='overview'?<>
          <Fields items={[['Account reference',row.account.reference],['Account type',row.account.name],['Client',row.owner.name],['Client reference',row.owner.reference],
            ['Environment',label(row.account.kind)],['Platform',row.account.platform],['Status',label(row.account.status)],['Currency',row.account.balance.currency],
            ['Leverage',row.account.leverage],['Created',date(row.account.createdAt)],['Last activity','Unavailable'],['Administrative review',!canManage?'Unavailable':state.state.status==='error'?'Unavailable':state.state.status==='loading'?'Loading':state.state.data?.flagged?'Flagged':'Not flagged']]}/>
          <div className="sc-actions"><SiteLink className="sc-button" href={clientPath(row.owner.id)}>View client <ArrowRight size={16}/></SiteLink></div>
          {row.request?.status==='pending' && <p className="sc-note">Account request pending. Live provisioning has not occurred.</p>}
        </>:tab==='transactions'?<Transactions service={service} id={id}/>:tab==='administrative'?
          state.state.status!=='success'?<ResourceStatus status={state.state.status} retry={state.retry}/>:state.state.data?.events.length?
          <div className="sc-records">{state.state.data.events.map(e=><div className="sc-record" key={e.id}><strong>{actionLabels[e.action]}</strong>
            <p>{date(e.at)} · {e.actor}</p><p>{e.reason}</p></div>)}</div>:<p>No administrative events recorded.</p>:
          section.state.status!=='success'?<ResourceStatus status={section.state.status} retry={section.retry}/>:
          section.state.data?.kind==='financial'?<>
            {row.request?.status==='pending'?<p>Live account is pending provisioning. Financial availability is unavailable.</p>:
              <Fields items={[['Balance',section.state.data.data.balance?money(section.state.data.data.balance)+' '+section.state.data.data.balance.currency:'Unavailable'],
                ['Equity',section.state.data.data.equity?money(section.state.data.data.equity)+' '+section.state.data.data.equity.currency:'Unavailable'],
                ['Reserved withdrawal funds',section.state.data.data.reserved?money(section.state.data.data.reserved):'Unavailable'],
                ['Available funds',section.state.data.data.available?money(section.state.data.data.available):'Unavailable']]}/>}
            <p className="sc-note">{label(row.account.kind)} environment · Withdrawal availability is provided by the shared eligibility service.</p>
          </>:section.state.data?.kind==='activity'?section.state.data.data.length?<ol className="sc-timeline">{section.state.data.data.map(e=><li key={e.at}><strong>{e.label}</strong><time>{date(e.at)}</time></li>)}</ol>:<p>No account activity recorded.</p>:
            section.state.data?.kind==='approval'?section.state.data.data?<><Fields items={[['Source status',label(section.state.data.data.sourceStatus)],['Review outcome',label(section.state.data.data.reviewStatus)]]}/>
              <SiteLink className="sc-button" href={approvalPath(section.state.data.data.id)}>Open Approval Center <ArrowRight size={16}/></SiteLink>
              <p className="sc-note">Review outcomes do not provision accounts.</p></>:<p>No approval projection available.</p>:null}
      </div></GlassPanel>
      {currentManage && <ManagementDialog service={service} row={row} session={session} state={currentManage} close={(saved)=>{setManage(null);setManageRequested(false);if(location.search) history.replaceState(null,'',location.pathname);setSaved(!!saved)}}/>}
    </>}
  </section>
}
