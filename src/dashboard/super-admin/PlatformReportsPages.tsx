import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, ClipboardCheck, Download, FileText, Network, Search, Wallet } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { visit } from '../../routing'
import { usePortalResource } from '../usePortalResource'
import { ResourceStatus } from '../ResourceStatus'
import { datePreset, decimal } from '../reports/model'
import { csvReport, downloadReport, pdfReport } from '../reports/export'
import { platformReportCatalog as catalog, platformTypes, reportStatuses, validatePlatformQuery, type PlatformQuery,
  type PlatformReportType, type PlatformSnapshot, type createPlatformReports } from './platformReports'
import { periodFor } from './analytics'
import './platformReports.css'
import type { SettingValues } from './settingsCatalog'

type Service=ReturnType<typeof createPlatformReports>
const base='/super-admin/reports'
const presets=['Today','Last 7 Days','Last 30 Days','This Month','Last Month','Last 3 Months','This Year','Custom Range']
const categories=['All categories','Financial','Client','Partner','Operational']
const icons={Financial:Wallet,Client:FileText,Partner:Network,Operational:ClipboardCheck}
const go=(path:string)=>visit(new URL(path,location.origin))
const presetDates=(preset:string)=>preset==='Last 30 Days'?periodFor('1M'):datePreset(preset)
const money=(n:number)=>'USD '+decimal(n)
const iconFor=(category:string)=>icons[category as keyof typeof icons]??FileText

function FundingChart({points}:{points:{date:string;deposits:number;withdrawals:number;net:number}[]}) {
  const [mode,setMode]=useState<'funding'|'net'>('funding')
  const values=points.flatMap(p=>mode==='funding'?[p.deposits,p.withdrawals]:[p.net])
  const max=Math.max(1,...values.map(Math.abs)),negative=values.some(v=>v<0)
  const zero=negative?100:170,scale=negative?76:135,step=480/Math.max(1,points.length)
  return <GlassPanel interactive={false} className="pr-panel">
    <div className="pr-line"><div><h3>Funding analytics</h3><p>Completed live funding · USD · UTC completion date</p></div>
      <label>Series <select value={mode} onChange={e=>setMode(e.target.value as typeof mode)}>
        <option value="funding">Deposits vs withdrawals</option><option value="net">Net external funding</option></select></label></div>
    {!points.length?<p className="pr-empty">No verified completed funding in this period.</p>:
      <><svg className="pr-chart" viewBox="0 0 570 210" role="img" aria-label={mode==='funding'?'Completed deposits and withdrawals by UTC day':'Net external funding by UTC day'}>
        <text x="4" y="28">{decimal(max)}</text><text x="12" y={zero+4}>0</text>
        <path d={'M70 '+zero+' H550 M70 24 H550'} stroke="#ffffff38" fill="none"/>
        {points.map((p,i)=>{
          const x=70+i*step,w=Math.max(1,step*.36)
          const vals=mode==='funding'?[p.deposits,p.withdrawals]:[p.net]
          return <g key={p.date}>{vals.map((v,j)=><rect key={j} x={x+j*w} y={v>=0?zero-v/max*scale:zero}
            width={w} height={Math.abs(v)/max*scale} fill={j?'#b0b2bd':'#ef2442'}>
            <title>{p.date} · {mode==='net'?'Net':j?'Withdrawals':'Deposits'} {money(v)}</title></rect>)}</g>
        })}
        <text x="70" y="201">{points[0].date}</text><text x="550" y="201" textAnchor="end">{points.at(-1)?.date}</text>
      </svg><p className="pr-legend"><i/> {mode==='net'?'Net funding':'Deposits'} {mode==='funding' && <><i className="pr-silver"/> Withdrawals</>}</p>
      <details><summary>Daily values</summary><ul>{points.map(p=><li key={p.date}>{p.date} · {mode==='net'?money(p.net):money(p.deposits)+' deposits / '+money(p.withdrawals)+' withdrawals'}</li>)}</ul></details></>}
  </GlassPanel>
}
function Library({service}:{service:Service}) {
  const [search,setSearch]=useState(''),[category,setCategory]=useState('All categories')
  const rows=platformTypes.filter(t=>service.canGenerate(t) && (category==='All categories'||catalog[t].category===category) &&
    (catalog[t].title+' '+catalog[t].description).toLowerCase().includes(search.trim().toLowerCase()))
  return <section className="pr-section"><div className="pr-line"><div><h3>Report library</h3><p>Choose a source-backed report to configure.</p></div>
    <div className="pr-filters"><label><Search size={15}/> Search reports<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Report name"/></label>
      <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div></div>
    {!rows.length?<p className="pr-empty">No reports match your filters. <button onClick={()=>{setSearch('');setCategory('All categories')}}>Clear filters</button></p>:
      <div className="pr-library">{rows.map(t=>{const d=catalog[t],Icon=iconFor(d.category);return <GlassPanel key={t} interactive={false} className="pr-card">
        <div className="pr-line"><Icon size={21}/><span className="sa-badge">{d.category}</span></div><h4>{d.title}</h4><p>{d.description}</p>
        <small>{d.dated?'UTC date range':'Current snapshot'} · {d.filters.length?d.filters.join(', '):'No filters'} · PDF / CSV</small>
        <SiteLink className="sc-button" href={base+'/generate/'+t}>Generate Report</SiteLink></GlassPanel>})}</div>}
  </section>
}
function Dashboard({service,revision}:{service:Service;revision:number}) {
  const [period,setPeriod]=useState(()=>periodFor('1M'))
  const load=useCallback((s:AbortSignal)=>service.dashboard(period.from,period.to,s),[service,period])
  const {state,retry}=usePortalResource(load,revision)
  return <div className="pr-page"><header className="pr-line"><div className="sc-heading"><p className="sc-crumb">Super Admin / Reports</p>
    <h2>Reports &amp; Analytics</h2><p>Generate platform reports and monitor financial, client, trading account and operational activity.</p></div>
    <SiteLink className="sc-button" href={base+'/history'}>Report history</SiteLink></header>
    <div className="pr-line"><h3>Platform overview</h3><label>UTC from <input type="date" value={period.from} onChange={e=>e.target.value && setPeriod({...period,from:e.target.value})}/>
      {' '}to <input type="date" value={period.to} onChange={e=>e.target.value && setPeriod({...period,to:e.target.value})}/></label></div>
    {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:<>
      <div className="pr-kpis">{[
        ['Registered Clients',String(state.data.registered),'Current shared identities'],
        ['Active Live Accounts',String(state.data.activeLive),'Current shared accounts'],
        ['Completed Deposits',money(state.data.financial.deposits.minor),'Live · selected period'],
        ['Completed Withdrawals',money(state.data.financial.withdrawals.minor),'Live payouts · selected period'],
        ['Pending Reviews',String(state.data.pending),'Current approval queue'],
        ['Generated Reports',state.data.generated===null?'Unavailable':String(state.data.generated),'Local history, up to 100'],
      ].map(([label,value,note])=><GlassPanel key={label} interactive={false} className="pr-kpi"><Activity size={18}/>
        <span>{label}<strong>{value}</strong><small>{note}</small></span></GlassPanel>)}</div>
      <FundingChart points={state.data.financial.trends}/>
      <div className="pr-distributions">
        <Distribution title="Trading account distribution" rows={state.data.environments}/>
        {state.data.verification && <Distribution title="Verification requests" rows={[
          {label:'Pending review',count:state.data.verification.pending},
          {label:'Approved',count:state.data.verification.approved},
          {label:'Additional information',count:state.data.verification.information},
          {label:'Other',count:state.data.verification.total-state.data.verification.pending-state.data.verification.approved-state.data.verification.information}
        ]}/>}
      </div>
      <p className="sc-note">Demo source data. {state.data.financial.uncovered} completed records lack supported coverage. Fees are excluded from payout totals. Current counts do not use the date range.</p>
    </>}
    <Library service={service}/>
  </div>
}
function Distribution({title,rows}:{title:string;rows:{label:string;count:number}[]}) {
  const total=rows.reduce((n,r)=>n+r.count,0)
  return <GlassPanel interactive={false} className="pr-panel"><h3>{title}</h3><p>Current source records</p>
    {!total?<p className="pr-empty">No source records available.</p>:<ul className="pr-distribution-list">
      {rows.map(r=><li key={r.label}><div><span>{r.label}</span><strong>{r.count}</strong></div>
        <span className="pr-track" aria-hidden><i style={{width:(r.count/total*100)+'%'}}/></span></li>)}</ul>}</GlassPanel>
}
function Generator({service,type,defaultPreset}:{service:Service;type:PlatformReportType;defaultPreset:SettingValues['reportPreset']}) {
  const d=catalog[type],initial=()=>({type,...presetDates(defaultPreset)})
  const [q,setQ]=useState<PlatformQuery>(initial),[preset,setPreset]=useState<string>(defaultPreset)
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),lock=useRef(false)
  const controller=useRef<AbortController|null>(null)
  useEffect(()=>()=>controller.current?.abort(),[])
  const changeType=(t:PlatformReportType)=>go(base+'/generate/'+t)
  async function submit(e:React.FormEvent) {
    e.preventDefault()
    if(lock.current) return
    setError('')
    try {
      validatePlatformQuery(q)
      lock.current=true;setBusy(true)
      const c=new AbortController();controller.current=c
      const s=await service.generate(q,crypto.randomUUID(),c.signal)
      go(base+'/preview/'+s.reference)
    } catch(err) {setError(err instanceof Error?err.message:'Report generation failed.')}
    finally {lock.current=false;setBusy(false);controller.current=null}
  }
  return <div className="pr-page"><SiteLink href={base} className="sc-button">Back to reports</SiteLink>
    <div className="sc-heading"><h2>Configure report</h2><p>Choose a reporting period and supported filters. Dates use UTC.</p></div>
    <GlassPanel interactive={false} className="pr-panel"><form onSubmit={submit} className="pr-form">
      <label>Report type<select value={type} onChange={e=>changeType(e.target.value as PlatformReportType)}>
        {platformTypes.filter(t=>service.canGenerate(t)).map(t=><option key={t} value={t}>{catalog[t].title}</option>)}</select></label>
      <p>{d.description}</p>
      {d.dated?<><label>Date preset<select value={preset} onChange={e=>{setPreset(e.target.value);
        if(e.target.value!=='Custom Range') setQ({...q,...presetDates(e.target.value)})}}>
        {presets.map(p=><option key={p}>{p}</option>)}</select></label>
        <div className="pr-form-row"><label>Start date UTC<input type="date" required value={q.from} onChange={e=>{setPreset('Custom Range');setQ({...q,from:e.target.value})}}/></label>
          <label>End date UTC<input type="date" required value={q.to} onChange={e=>{setPreset('Custom Range');setQ({...q,to:e.target.value})}}/></label></div></>:
        <p>Current source snapshot · date filters do not apply.</p>}
      {d.filters.map(f=>{
        const k=f==='type'?'transactionType':f as 'client'|'account'|'status'|'currency'|'partner'|'campaign'
        return <label key={f}>{f==='type'?'Transaction type':f[0].toUpperCase()+f.slice(1)+(f==='status'||f==='currency'?'':' reference')}
          {f==='currency'||f==='type'||f==='status'?<select value={q[k]??''} onChange={e=>setQ({...q,[k]:e.target.value})}>
            <option value="">All</option>{(f==='currency'?['USD']:f==='status'?reportStatuses(type):['deposit','withdrawal','transfer']).map(v=><option key={v}>{v}</option>)}</select>:
            <input value={q[k]??''} required={type==='account-statement' && f==='account'} maxLength={80}
              placeholder={f==='status'?'Exact source status':'Optional reference'} onChange={e=>setQ({...q,[k]:e.target.value.trim()})}/>}</label>
      })}
      {error && <p role="alert" className="pr-error">{error}</p>}
      <div className="pr-line"><button type="submit" className="portal-primary" disabled={busy}>{busy?'Generating…':'Generate Report'}</button>
        <button type="button" className="sc-button" disabled={busy} onClick={()=>{setQ(initial());setPreset('Custom Range');setError('')}}>Reset filters</button></div>
    </form></GlassPanel></div>
}
function Preview({service,id}:{service:Service;id:string}) {
  const load=useCallback((s:AbortSignal)=>service.snapshot(id,s),[service,id])
  const {state,retry}=usePortalResource(load)
  if(state.status!=='success') return <ResourceStatus status={state.status} retry={retry}/>
  if(!state.data) return <div className="pr-page"><h2>Snapshot unavailable</h2><p>Snapshots are kept in this session only. Generate a fresh report from the library.</p><SiteLink href={base}>Back to reports</SiteLink></div>
  return <PreviewContent key={id} service={service} snapshot={state.data}/>
}
function PreviewContent({service,snapshot:s}:{service:Service;snapshot:PlatformSnapshot}) {
  const [page,setPage]=useState(1),[sort,setSort]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const lock=useRef(false),pages=Math.max(1,Math.ceil(s.rows.length/10))
  async function exportFile(format:'pdf'|'csv') {
    if(lock.current) return
    lock.current=true;setBusy(true);setError('')
    try {
      const data=await service.exportSnapshot(s.reference,new AbortController().signal)
      const blob=format==='pdf'?await pdfReport(data):new Blob([csvReport(data)],{type:'text/csv;charset=utf-8'})
      downloadReport(blob,data,format)
    } catch(err) {setError(err instanceof Error?err.message:'Export failed.')}
    finally {lock.current=false;setBusy(false)}
  }
  const rows=sort?s.rows.slice().sort((a,b)=>a[0].localeCompare(b[0])):s.rows
  return <div className="pr-page"><SiteLink href={base} className="sc-button">Back to reports</SiteLink>
    <GlassPanel interactive={false} className="pr-panel"><div className="pr-line"><div><p className="pr-brand">Fox<span>nance</span></p>
      <h2>{s.title}</h2><p>{s.reference} · Generated {s.generated}</p></div>
      {service.canExport(s.type) && <div className="pr-filters">{(['pdf','csv'] as const).map(f=><button key={f} className="sc-button" disabled={busy} onClick={()=>exportFile(f)}><Download size={15}/> Download {f.toUpperCase()}</button>)}</div>}</div>
      <p>{s.scope} · {s.from} to {s.to} UTC · {s.currency}</p><p>{s.filterSummary.join(' · ')||'No additional filters'}</p>
      <p className="report-notice">{s.notice}</p><p>Records: {s.rows.length}</p>
      {error && <p role="alert">{error}</p>}
      <SiteLink href={base+'/generate/'+s.type} className="sc-button">Configure fresh report</SiteLink>
      <div className="pr-line"><h3>Report records</h3><button className="sc-button" onClick={()=>{setSort(!sort);setPage(1)}}>{sort?'Source order':'Sort by reference'}</button></div>
      {!rows.length?<p className="pr-empty">No records match this report.</p>:<>
        <div className="pr-record-table sc-table-scroll" role="region" aria-label="Report records" tabIndex={0}>
        <table className="sc-table"><thead><tr>{s.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{rows.slice((page-1)*10,page*10).map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
        <div className="pr-record-cards">{rows.slice((page-1)*10,page*10).map((r,i)=>
          <dl key={i}>{r.map((c,j)=><div key={j}><dt>{s.columns[j]}</dt><dd>{c||'—'}</dd></div>)}</dl>)}</div>
      </>}
      <div className="sc-pagination"><span>Page {page} of {pages}</span><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
        <button disabled={page===pages} onClick={()=>setPage(page+1)}>Next</button></div>
    </GlassPanel></div>
}
function History({service,revision}:{service:Service;revision:number}) {
  const load=useCallback((s:AbortSignal)=>service.history(s),[service])
  const {state,retry}=usePortalResource(load,revision)
  return <div className="pr-page"><SiteLink href={base} className="sc-button">Back to reports</SiteLink>
    <GlassPanel interactive={false} className="pr-panel"><h2>Report history</h2><p>Local generation metadata. Previous snapshots are not stored permanently.</p>
      {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:!state.data.length?<p className="pr-empty">No reports generated yet.</p>:
        <div className="sc-table-scroll"><table className="sc-table"><thead><tr><th>Report</th><th>Generated UTC</th><th>Period</th><th>Records</th><th>Action</th></tr></thead>
          <tbody>{state.data.map(h=><tr key={h.id}><td>{catalog[h.type].title}</td><td>{h.generated}</td><td>{h.from} – {h.to}</td><td>{h.count}</td>
            <td><SiteLink href={base+'/generate/'+h.type}>Configure fresh report</SiteLink></td></tr>)}</tbody></table></div>}
    </GlassPanel></div>
}
export function PlatformReportsPage({service,path,revision,defaultPreset}:{service:Service;path:string;revision:number;defaultPreset:SettingValues['reportPreset']}) {
  if(path===base) return <Dashboard service={service} revision={revision}/>
  if(path===base+'/history') return <History service={service} revision={revision}/>
  const parts=path.slice(base.length+1).split('/')
  if(parts.length===2 && parts[0]==='generate' && Object.hasOwn(catalog,parts[1]) && service.canGenerate(parts[1] as PlatformReportType))
    return <Generator key={parts[1]} service={service} type={parts[1] as PlatformReportType} defaultPreset={defaultPreset}/>
  if(parts.length===2 && parts[0]==='preview') return <Preview key={parts[1]} service={service} id={parts[1]}/>
  return <div className="pr-page"><h2>Report unavailable</h2><SiteLink href={base}>Back to reports</SiteLink></div>
}
