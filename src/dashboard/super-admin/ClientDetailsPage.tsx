import { useCallback, useLayoutEffect, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { money, transactionDate } from '../format'
import { usePortalResource } from '../usePortalResource'
import { Avatar, Badge } from './ClientVisuals'
import type { ClientDetailSection, ClientSection, DirectoryClient, createClientDirectory } from './clientDirectory'
import type { HistoryType } from '../transactionDomain'
import type { PortalSession } from '../domain'
import { AdministrativeSummary, type Administration } from './ClientManagement'
type DirectoryService = ReturnType<typeof createClientDirectory>

const sections: {id:ClientSection | 'overview'; label:string}[] = [
  {id:'overview',label:'Overview'}, {id:'accounts',label:'Trading Accounts'}, {id:'verification',label:'Verification'},
  {id:'transactions',label:'Transactions'}, {id:'partner',label:'IB / Partner'}, {id:'support',label:'Support'}, {id:'activity',label:'Activity'},
]
const label = (s:string) => s.replaceAll('_',' ')
function Fields({items}: {items: [string,string | number | null][]}) {
  return <dl className="sc-fields">{items.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value ?? 'Unavailable'}</dd></div>)}</dl>
}
function SectionContent({data}: {data:ClientDetailSection}) {
  if (data.kind==='unavailable') return <div className="sc-empty"><h3>Shared data unavailable</h3>
    <p>This simulated directory record has no linked account, financial or workspace services.</p></div>
  if (data.kind==='accounts') return data.items.length ? <div className="sc-detail-grid">{data.items.map(a=>
    <GlassPanel key={a.id} className="sc-detail-card" interactive={false}><h3>{a.reference}</h3>
      <Fields items={[['Account type',a.name],['Environment',a.kind],['Platform',a.platform],['Status',a.status],
        [a.kind==='live'?'Live balance':'Demo balance',money(a.balance)],['Equity',money(a.equity)],['Leverage',a.leverage],
        ['Reserved',a.reserved?money(a.reserved):null],['Available',a.available?money(a.available):null],
        ['Created',a.createdAt?transactionDate(a.createdAt):null]]}/></GlassPanel>)}</div> : <p>No trading accounts available.</p>
  if (data.kind==='verification') return <><Badge status={data.status}/>
    {data.requests.length ? data.requests.map(r=><div className="sc-record" key={r.id}><h3>{r.id}</h3>
      <Fields items={[['Status',label(r.status)],['Submitted',transactionDate(r.submitted)],['Updated',transactionDate(r.updated)]]}/></div>)
      : <p>No verification requests available.</p>}</>
  if (data.kind==='transactions') return data.items.length ? <div className="sc-records">{data.items.map(t=>
    <details className="sc-record" key={t.id}><summary><strong>{t.id}</strong> · {label(t.type)} · {money(t.amount)} · {label(t.status)}</summary>
      <Fields items={[['Account',t.accountReference],['Created',transactionDate(t.createdAt)],['Status',label(t.status)],
        ['Currency',t.amount.currency],['Amount',money(t.amount)]]}/>
      {t.history.map((h,i)=><p key={i}>{label(h.status)} · {transactionDate(h.at)}</p>)}</details>)}</div> : <p>No transactions available.</p>
  if (data.kind==='partner') return <Fields items={[['Partner status',data.status],['Referrals',data.referrals]]}/>
  if (data.kind==='support') return data.items.length ? <><p>{data.total} support tickets · showing {data.items.length}</p>
    {data.items.map(t=><div className="sc-record" key={t.reference}><h3>{t.reference} · {t.subject}</h3>
      <Fields items={[['Status',label(t.status)],['Created',transactionDate(t.created)],['Updated',transactionDate(t.updated)]]}/></div>)}</> : <p>No support tickets available.</p>
  return data.items.length ? <ol className="sc-timeline">{data.items.map((a,i)=><li key={a.at+':'+i}>
    <strong>{a.label}</strong><time dateTime={a.at}>{transactionDate(a.at)}</time></li>)}</ol> : <p>No client activity available.</p>
}
function Overview({client}: {client:DirectoryClient}) {
  return <><Fields items={[['Display name',client.name],['Client reference',client.reference],['Email',client.email],
    ['Country',client.country],['Registered',client.registered],['Verification',label(client.verification)],
    ['Live accounts',client.live],['Demo accounts',client.demo],['Partner status',client.partner]]}/>
    {client.source==='simulated' && <p className="sc-note">Simulated directory entry. Shared services are unavailable.</p>}</>
}
function Detail({client, service, admin, session, revision}: {client:DirectoryClient; service:DirectoryService; admin:Administration;session:PortalSession;revision:number}) {
  const [tab,setTab] = useState<ClientSection | 'overview'>('overview')
  const [cursors,setCursors] = useState<(string | undefined)[]>([undefined])
  const [type,setType] = useState<HistoryType | 'all'>('all')
  const load = useCallback((signal:AbortSignal) => tab==='overview' ? Promise.resolve(null) :
    service.section(client.id,tab,signal,{cursor:cursors.at(-1),type}),[service,client.id,tab,cursors,type])
  const resource = usePortalResource(load,revision,true)
  function select(next:ClientSection | 'overview') {setTab(next);setCursors([undefined]);setType('all')}
  return <>
    <GlassPanel className="sc-client-header" interactive={false}><Avatar name={client.name}/>
      <div><h2>{client.name}</h2><p>{client.reference} · {client.email}</p></div>
      <Badge status={client.verification}/><span className="sa-badge limited">{client.source==='shared'?'Shared demo':'Simulated'}</span>
    </GlassPanel>
    <AdministrativeSummary client={client} admin={admin} session={session} revision={revision}/>
    <div className="sc-tabs" role="tablist" aria-label="Client details sections">
      {sections.map((s,i)=><button key={s.id} role="tab" id={'sc-tab-'+s.id} aria-controls="sc-tab-panel" aria-selected={tab===s.id}
        tabIndex={tab===s.id?0:-1} onClick={()=>select(s.id)} onKeyDown={e=>{
          if (!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
          e.preventDefault()
          const n=e.key==='Home'?0:e.key==='End'?sections.length-1:(i+(e.key==='ArrowRight'?1:-1)+sections.length)%sections.length
          select(sections[n].id); document.getElementById('sc-tab-'+sections[n].id)?.focus()
        }}>{s.label}</button>)}
    </div>
    <GlassPanel className="sc-section" interactive={false}>
      <div id="sc-tab-panel" role="tabpanel" aria-labelledby={'sc-tab-'+tab} tabIndex={0}>
        <h3>{sections.find(s=>s.id===tab)?.label}</h3>
        {tab==='transactions' && <label className="sc-sort">Transaction type
          <select value={type} onChange={e=>{setType(e.target.value as HistoryType | 'all');setCursors([undefined])}}>
            <option value="all">All types</option><option value="deposit">Deposits</option>
            <option value="withdrawal">Withdrawals</option><option value="transfer">Transfers</option>
          </select></label>}
        {tab==='overview' ? <Overview client={client}/> : resource.state.status!=='success'
          ? <ResourceStatus status={resource.state.status} retry={resource.retry}/> : resource.state.data && <>
            <SectionContent data={resource.state.data}/>
            {resource.state.data.kind==='transactions' && (cursors.length>1 || resource.state.data.nextCursor) &&
              <div className="sc-pagination"><span>Page {cursors.length} · {resource.state.data.total} transactions</span>
                <button disabled={cursors.length===1} onClick={()=>setCursors(c=>c.slice(0,-1))}><ChevronLeft size={16}/>Previous</button>
                <button disabled={!resource.state.data.nextCursor} onClick={()=>{
                  const d=resource.state; if(d.status==='success' && d.data?.kind==='transactions' && d.data.nextCursor)
                    setCursors(c=>[...c,d.data?.kind==='transactions'?d.data.nextCursor:undefined])
                }}>Next<ChevronRight size={16}/></button></div>}
          </>}
      </div>
    </GlassPanel>
  </>
}
export function ClientDetailsPage({id, service, admin, session, revision}: {id:string; service:DirectoryService;admin:Administration;session:PortalSession; revision:number}) {
  useLayoutEffect(()=>{ window.scrollTo({top:0,behavior:'instant'}) },[id])
  const load = useCallback((signal:AbortSignal)=>service.get(id,signal),[service,id])
  const client = usePortalResource(load,revision,true)
  return <section className="sc-page">
    <SiteLink className="sc-back" href="/super-admin/users"><ArrowLeft size={16}/> Back to Users &amp; Clients</SiteLink>
    <p className="sc-crumb">Platform / Users &amp; Clients / Client Details</p>
    {client.state.status!=='success' ? <ResourceStatus status={client.state.status} retry={client.retry}/> :
      client.state.data ? <Detail key={id} client={client.state.data} service={service} admin={admin} session={session} revision={revision}/> :
        <GlassPanel className="sc-section" interactive={false}><h2>Client unavailable</h2><p>This client reference could not be found.</p></GlassPanel>}
  </section>
}
