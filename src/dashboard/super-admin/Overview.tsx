import { useCallback, useState } from 'react'
import { ArrowRight, ArrowUp, ArrowDown, CalendarDays, ChevronDown, Menu } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { money } from '../format'
import { usePortalResource } from '../usePortalResource'
import { periodFor, ranges, boundaries } from './analytics'
import type { Overview, Period, PlatformService, Trend } from './domain'
import { nav } from './navigation'
import { Monitoring } from './Monitoring'
import { Controls } from './Controls'
import type { RoleManagement } from './roleManagement'
import type { ApprovalCenter } from './approvalCenter'
import './overview.css'

const labels = { '1D':'Today', '7D':'Last 7 Days', '1M':'Last 30 Days', '3M':'Last 90 Days', YTD:'This Year', '6M':'Last 180 Days', '1Y':'Last 365 Days', custom:'Custom Range' }
type Range = keyof typeof labels
function CustomRange({period, close, apply}: {period:Period; close:()=>void; apply:(p:Period)=>void}) {
  const [invalid,setInvalid] = useState(false)
  return <Modal onClose={close} className="sa-modal">
    <h2 id="dialog-heading">Custom range</h2>
    <form onSubmit={e => {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      const next = {from:String(form.get('from')), to:String(form.get('to'))}
      try { boundaries(next) } catch { setInvalid(true); return }
      apply(next)
      close()
    }}>
      {(['from','to'] as const).map(k => <label key={k}>{k === 'from' ? 'From' : 'To'} (UTC)
        <input type="date" name={k} required defaultValue={period[k]} max={periodFor('1D').to} /></label>)}
      {invalid && <p role="alert">Select 1–366 days in chronological order.</p>}
      <button className="portal-primary">Apply range</button>
    </form>
  </Modal>
}

// The six outlines use one coordinate system, stroke and corner treatment.
const paths = [
  'M16 21v-2c0-2-2-4-4-4H6c-2 0-4 2-4 4v2z M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4a3.5 3.5 0 0 1 0 7 M17 15q5 0 5 4v2h-3',
  'M12 2 1.5 7 12 12 22.5 7Z M1.5 12 12 17 22.5 12 M1.5 17 12 22 22.5 17',
  'M12 2v13m-5-5 5 5 5-5 M2 14v5q0 2 2 2h16q2 0 2-2v-5',
  'M12 16V3m-5 5 5-5 5 5 M2 14v5q0 2 2 2h16q2 0 2-2v-5',
  'M2 21v-7h4v7z M10 21V8h4v13z M18 21V2h4v19z',
  'M8 5H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3 M9 2h6q1 0 1 1v3H8V3q0-1 1-1 M7 13l4 4 6-6',
]
function Delta({trend}: {trend:Trend}) {
  const diff = trend.change
  if (diff === null) return <small>Settled · UTC</small>
  const Arrow = diff < 0 ? ArrowDown : ArrowUp
  return <small title="Compared with the previous equal period" className={'sa-badge '+(diff<0?'negative':'positive')}>
    {diff !== 0 && <Arrow size={12} />}{diff > 0 ? '+' : ''}{diff.toFixed(2)}%
  </small>
}
function Metrics({data}: {data:Overview}) {
  const cards = [
    ['Total Clients',data.clients ?? '—','Current'],
    ['Active Accounts',data.active ?? '—','Live · Current'],
    ['Completed Deposits',data.fundingAvailable?money(data.deposits.value):'Unavailable',
      <>{data.fundingAvailable && <Delta trend={data.deposits}/>} <SiteLink href={nav.financial.path}>Financial Oversight <ArrowRight size={13}/></SiteLink></>],
    ['Completed Withdrawals',data.fundingAvailable?money(data.withdrawals.value):'Unavailable',
      <>{data.fundingAvailable && <Delta trend={data.withdrawals}/>} <SiteLink href={nav.financial.path}>Financial Oversight <ArrowRight size={13}/></SiteLink></>],
    ['Trading Volume',money(data.volume.value),<><Delta trend={data.volume}/> <small>Simulated</small></>],
    ['Pending Approvals',data.approvalSummary?.pending ?? '—',<><small>Review pending · Source pending {data.approvalSummary?.sourcePending ?? '—'}</small>
      <SiteLink className="portal-primary" href={nav.approvals.path}>Review <ArrowRight size={13}/></SiteLink></>],
  ] as const
  return <div className="sa-metrics">{cards.map(([label,value,note],i)=>
    <GlassPanel key={label} className="sa-kpi glass-panel--raised">
      <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={paths[i]}/></svg></span>
      <div><h3>{label}</h3><strong>{value}</strong><div>{note}</div></div>
    </GlassPanel>)}</div>
}

export function Dashboard({service,roles,approvals,revision,toggle}: {service:PlatformService;roles:RoleManagement;approvals:ApprovalCenter;revision:number;toggle:()=>void}) {
  const [range,setRange] = useState<Range>('1M')
  const [period,setPeriod] = useState(()=>periodFor('1M'))
  const [custom,setCustom] = useState(false)
  const load = useCallback((signal:AbortSignal)=>service.overview(period,signal),[service,period])
  const {state,retry} = usePortalResource(load,revision)
  function select(key:Range) {
    if(key==='custom') { setCustom(true); return }
    setPeriod(periodFor(key))
    setRange(key)
  }
  return <>
    <div className="sa-welcome">
      <button className="portal-icon-button" onClick={toggle} aria-label="Toggle sidebar"><Menu size={20}/></button>
      <div><h2>Welcome, Super Admin</h2>
        <p>You have full control over the Foxnance platform. Monitor operations, manage users, set permissions, and configure approval rules.</p>
      </div>
      <label className="sa-date"><CalendarDays size={15}/>
        <select aria-label="Dashboard date range" value={range === 'custom' ? 'selected' : range} onChange={e=>select(e.target.value as Range)}>
          {range === 'custom' && <option value="selected" disabled>{period.from} – {period.to}</option>}
          {Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select><ChevronDown size={14}/>
      </label>
    </div>
    {custom && <CustomRange period={period} close={()=>setCustom(false)} apply={p=>{setPeriod(p);setRange('custom')}} />}
    {state.status !== 'success' ? <div className={'sa-state '+state.status}><ResourceStatus status={state.status} retry={retry}/></div> :
      <div className="sa-board">
        <Metrics data={state.data}/>
        <Monitoring data={state.data} range={range} select={select} periods={Object.keys(ranges).filter(k=>k !== 'YTD') as (keyof typeof ranges)[]}/>
        <Controls policy={state.data.policy} roles={roles} approvals={approvals} revision={revision}/>
        <p className="portal-footnote">Demo data · Funding and simulated analytics use {period.from} – {period.to} UTC. Latest activity spans all dates. Access and rules are read-only examples.</p>
      </div>}
  </>
}
