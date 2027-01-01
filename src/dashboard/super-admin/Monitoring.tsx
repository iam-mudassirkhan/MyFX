import { useId, useState } from 'react'
import { CircleGauge, Cpu, CreditCard, Database, Info, ShieldCheck } from 'lucide-react'
import { money, transactionDate } from '../format'
import { historyStatusLabel } from '../mockHistory'
import type { Overview } from './domain'
import { nav } from './navigation'
import { Details, Panel, Table, ViewAll } from './Panel'
import { SiteLink } from '../../components/ui/SiteLink'

const date = (at:string) => new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(at))
function Plot({points}: {points:Overview['sessions']}) {
  const id = useId()
  const [active,setActive] = useState<number|null>(null)
  if (!points.length) return <p>No data for this range.</p>
  const values = points.map(p=>p.value)
  const min = Math.floor(Math.min(...values)/1000)*1000
  const step = Math.max(1,Math.ceil((Math.max(...values)-min)/1000))*250
  const x = (i:number)=>i / Math.max(points.length-1,1)*100
  const y = (i:number)=>100-(values[i]-min)*25/step
  const line = points.map((_,i)=>{
    const mid = (x(i)+x(i-1))/2
    return i ? 'C'+mid+' '+y(i-1)+' '+mid+' '+y(i)+' '+x(i)+' '+y(i) : 'M0 '+y(i)
  }).join(' ')
  const last = points.length-1
  const hourly = points[0].at.slice(0,10) === points[last].at.slice(0,10)
  return <div className="sa-plot">
    <div className="sa-axis">{[4,3,2,1,0].map(n=><span key={n}>{(min+n*step).toLocaleString('en-US')}</span>)}</div>
    <div role="group" className="sa-graph" tabIndex={0}
      aria-label={'Simulated platform sessions. Low '+Math.min(...values)+', high '+Math.max(...values)+'. Use arrow keys to explore.'}
      onFocus={()=>setActive(last)} onBlur={()=>setActive(null)} onPointerLeave={()=>setActive(null)}
      onPointerMove={e=>{
        const rect=e.currentTarget.getBoundingClientRect()
        setActive(Math.max(0,Math.min(last,Math.round(last*(e.clientX-rect.left)/rect.width))))
      }}
      onKeyDown={e=>{
        const value = ({Home:0,End:last,ArrowRight:Math.min(last,(active??-1)+1),ArrowLeft:Math.max(0,(active??last+1)-1),Escape:null} as Record<string, number|null>)[e.key]
        if(value!==undefined) {e.preventDefault();setActive(value)}
      }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--brand-red)" stopOpacity=".58"/><stop offset="1" stopColor="var(--brand-red)" stopOpacity=".02"/>
        </linearGradient></defs>
        <path d={line+' L100 100H0Z'} fill={'url(#'+id+')'}/>
        <path d={line} stroke="var(--brand-red)" fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
      </svg>
      {active!==null && <div className="sa-marker" style={{left:x(active)+'%'}}>
        <i style={{top:y(active)+'%'}}/>
        <output style={active>last/2?{right:0}:{left:0}}>{transactionDate(points[active].at)}<br/>{values[active].toLocaleString('en-US')} sessions</output>
      </div>}
      <div className="sa-dates">{[...new Set([0,.25,.5,.75,1].map(f=>Math.round(last*f)))].map(i=>
        <span key={i}>{hourly?points[i].at.slice(11,16):date(points[i].at)}</span>)}</div>
    </div>
  </div>
}
const healthIcons = [CircleGauge,Cpu,CreditCard,ShieldCheck,Database]
function Compact({value,short}: {value:string;short:string}) {
  return <><span className="sa-full">{value}</span><span className="sa-short" title={value}>{short}</span></>
}
function Recent({data}: {data:Overview}) {
  return <>
    <Panel title="Recent Users" tools={<ViewAll href={nav.users.path} label="users"/>}>
      {data.users.items.length ? <Table name="Recent users" columns={['User ID','Name','Type','Joined','Status','⋯']}>
        {data.users.items.map(u=><tr key={u.id}>
          <td><Compact value={u.id} short={u.id.length>8?'FX…'+u.id.slice(-4):u.id}/></td>
          <td><Compact value={u.name} short={u.name.replace('Demo ','').replace('Sales & Marketing','Sales')}/></td>
          <td><Compact value={u.type} short={u.type==='Client'?'Client':'Staff'}/></td><td>{u.joined ? <time dateTime={u.joined} title={u.joined}>{date(u.joined)}</time> : '—'}</td>
          <td><span className="sa-badge limited">{u.status}</span></td>
          <td><Details label={u.name}><p>{u.type} · {u.id}</p>{u.href && <SiteLink href={u.href}>View client</SiteLink>}</Details></td>
        </tr>)}
      </Table>:<p>No recent users.</p>}
    </Panel>
    <Panel title="Recent Transactions" tools={<ViewAll href={nav.financial.path} label="transactions"/>}>
      {data.recent.items.length ? <Table name="Recent transactions" columns={['Time','User','Type','Amount','Status']}>
        {data.recent.items.map(t=>{
          const done=t.status==='completed', failed=['failed','rejected','cancelled','expired'].includes(t.status)
          return <tr key={t.id}>
            <td><time dateTime={t.createdAt} title={transactionDate(t.createdAt)}>{date(t.createdAt)}<br/>{t.createdAt.slice(11,16)}</time></td>
            <td><Compact value={t.user} short={t.user.slice(0,2)+'…'+t.user.slice(-4)}/></td><td className="sa-type">{t.type}</td>
            <td className={done && t.type!=='transfer' ? t.type==='deposit'?'positive':'negative':''}>
              {money(t.amount,done && t.type==='deposit')}</td>
            <td><span className={'sa-badge '+(done?'positive':failed?'negative':'limited')}>{historyStatusLabel(t.status)}</span></td>
          </tr>
        })}
      </Table>:<p>No recent transactions.</p>}
      <small className="sa-hold">Reserved funds <b>{data.reserved ? money(data.reserved) : 'Unavailable'}</b></small>
    </Panel>
  </>
}
export function Monitoring<T extends string>({data,range,select,periods}: {
  data:Overview;range:string;select:(v:T)=>void;periods:T[]
}) {
  const [info,setInfo]=useState(false)
  return <div className="sa-monitor">
    <Panel title="Platform Overview" className="sa-chart" tools={<button className="sa-info" aria-label="About platform overview"
      aria-expanded={info} onClick={()=>setInfo(!info)}><Info size={14}/></button>}>
      <div className="sa-ranges" role="group" aria-label="Analytics range">
        {periods.map(k=><button key={k} aria-pressed={range===k} onClick={()=>select(k)}>{k}</button>)}
      </div>
      <p>{info?'Simulated session counts at UTC sample times. Range also updates funding and volume.':'Simulated sessions · UTC'}</p>
      <Plot points={data.sessions}/>
    </Panel>
    <Recent data={data}/>
    <Panel title="System Health" className="sa-health" description="Simulated">
      <ul>{data.health.map(({label,status},i)=>{
        const Icon=healthIcons[i] ?? CircleGauge
        return <li key={label}><Icon size={13}/>{label}<span className={'sa-badge '+(status==='Operational'?'positive':'limited')}>{status}</span></li>
      })}<li>Uptime (30 Days)<b className="positive">{data.uptime}</b></li></ul>
    </Panel>
  </div>
}
