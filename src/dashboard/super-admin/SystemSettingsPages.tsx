import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, Globe, History, Network, Settings, ShieldCheck, SlidersHorizontal, Wallet } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { Modal } from '../../components/ui/Modal'
import { SiteLink } from '../../components/ui/SiteLink'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import type { PortalSession } from '../domain'
import { hasPermission } from '../permissions'
import { dashboardDemoEnabled } from '../config'
import { depositOptions } from '../depositConfig'
import { withdrawalOptions } from '../withdrawalConfig'
import { money } from '../format'
import { adminDate, categoryIds, defaultSettings, isCategory, settingIds, settingsCatalog, settingsCategories,
  type SettingId, type SettingValues, type SettingsCategory } from './settingsCatalog'
import { settingsPreferences } from './systemSettings'
import type { SettingsCommand, SystemSettingsService } from './systemSettings'
import './systemSettings.css'

const root='/super-admin/settings'
const icons={general:Settings,regional:Globe,operational:SlidersHorizontal,notifications:Bell,
  security:ShieldCheck,financial:Wallet,integrations:Network}
const idsFor=(category:SettingsCategory)=>settingIds.filter(id=>settingsCatalog[id].category===category)
const display=(id:SettingId,value:string|number)=>id==='dateFormat'?(value==='iso'?'YYYY-MM-DD':'Medium date'):String(value)

function Overview({service,revision,session}:{service:SystemSettingsService;revision:number;session:PortalSession}) {
  const load=useCallback((s:AbortSignal)=>service.overview(s),[service])
  const {state,retry}=usePortalResource(load,revision)
  return <div className="ss-page"><header className="sc-heading"><p className="sc-crumb">Super Admin / System Settings</p>
    <h2>System Settings</h2><p>Manage platform configuration, operational preferences and administrative settings.</p></header>
    {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:<>
      <div className="ss-stats">{[['Settings categories',categoryIds.length],['Editable settings',settingIds.filter(id=>settingsCatalog[id].editable).length],
        ['Configuration changes',state.data.version]].map(([label,value])=><GlassPanel key={label} interactive={false} className="ss-stat">
          <small>{label}</small><strong>{value}</strong></GlassPanel>)}</div>
      <div className="ss-line"><h3>Settings categories</h3>{hasPermission(session,'system-settings:history:view') &&
        <SiteLink className="sc-button" href={root+'/history'}><History size={16}/> Configuration history</SiteLink>}</div>
      <div className="ss-cards">{state.data.categories.map(({id,updated})=>{
        const c=settingsCategories[id],Icon=icons[id]
        return <GlassPanel key={id} interactive={false} className="ss-card"><Icon size={23} className="ss-icon"/>
          <span className="sa-badge">{c.editable?'Editable demo':'Read only'}</span><h3>{c.label}</h3><p>{c.description}</p>
          <small>{updated?'Updated '+adminDate(updated,state.data.values):'No recorded changes'}</small>
          <SiteLink className="sc-button" href={root+'/'+id}>Open settings</SiteLink></GlassPanel>
      })}</div>
    </>}
  </div>
}
function ReadOnly({category}:{category:SettingsCategory}) {
  if(category==='security') return <div className="ss-read"><h3>Security boundaries</h3>
    <dl>{[['Authentication mode',dashboardDemoEnabled?'Browser-local demo authentication':'Demo authentication disabled'],['Session model','Demo session stored per browser tab'],
      ['Role access','Centralized session permissions with route and service checks'],
      ['Production requirements','Server authentication, authorization, secure sessions and audit']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <SiteLink className="sc-button" href="/super-admin/roles">Roles & Permissions</SiteLink></div>
  if(category==='financial') return <div className="ss-read"><h3>Financial configuration</h3><p>Provisional demo values. Financial rules are code-managed.</p>
    <dl>{[['Currency','USD'],['Deposit methods',depositOptions.methods.filter(m=>m.available).map(m=>m.label).join(', ')],
      ['Withdrawal methods',withdrawalOptions.methods.filter(m=>m.available).map(m=>m.label).join(', ')],
      ['Demo deposit limits',money({minor:depositOptions.minimum,currency:'USD'})+' – '+money({minor:depositOptions.maximum,currency:'USD'})+' USD'],
      ['Demo withdrawal limits',money({minor:withdrawalOptions.minimum,currency:'USD'})+' – '+money({minor:withdrawalOptions.maximum,currency:'USD'})+' USD'],
      ['Reservations','Pending withdrawal funds remain held according to the shared eligibility service.'],
      ['Fees','Available only where a demo method defines fee rules.']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <div className="ss-line">{[['Deposits','deposits'],['Withdrawals','withdrawals'],['Financial Oversight','financial-oversight']].map(([label,path])=>
      <SiteLink key={path} className="sc-button" href={'/super-admin/'+path}>{label}</SiteLink>)}</div></div>
  return <div className="ss-read"><h3>Integration inventory</h3><p>Connection states describe the local demo architecture. No live health checks are available.</p>
    <dl>{[['MT5','Demo simulation'],['Payment gateways','Demo simulation'],['KYC provider','Not connected'],['Database','Browser-local demo storage'],
      ['Authentication backend','Not connected'],['Notification delivery','In-app demo only'],['CMS publishing backend','Browser-local demo only']]
      .map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
}
function useSettingsGuard(dirty:boolean) {
  useEffect(()=>{
    if(!dirty) return
    const before=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    const click=(e:MouseEvent)=>{
      if((e.target as Element).closest('a[href]') && !window.confirm('Discard unsaved settings?')) {e.preventDefault();e.stopImmediatePropagation()}
    }
    const url=location.href
    const pop=(e:PopStateEvent)=>{if(!window.confirm('Discard unsaved settings?')) {e.stopImmediatePropagation();history.pushState(null,'',url)}}
    window.addEventListener('beforeunload',before);document.addEventListener('click',click,true);window.addEventListener('popstate',pop,true)
    return ()=>{window.removeEventListener('beforeunload',before);document.removeEventListener('click',click,true);window.removeEventListener('popstate',pop,true)}
  },[dirty])
}
function Review({category,previous,next,action,onClose,onSave,busy,error}:{category:SettingsCategory;
  previous:SettingValues;next:SettingValues;action:'save'|'reset';onClose:()=>void;
  onSave:(reason:string)=>void;busy:boolean;error:string}) {
  const [reason,setReason]=useState('')
  const changed=idsFor(category).filter(id=>previous[id]!==next[id])
  return <Modal onClose={()=>{if(!busy) onClose()}} className="ss-modal">
    <h2 id="dialog-heading">{action==='reset'?'Confirm reset':'Review changes'}</h2>
    <p>Changes apply to this browser’s demo configuration only.</p>
    <div className="ss-diff">{changed.map(id=><div key={id}><strong>{settingsCatalog[id].label}</strong>
      <p>{display(id,previous[id])} → {display(id,next[id])}</p><small>{settingsCatalog[id].scope}</small></div>)}</div>
    <form onSubmit={e=>{e.preventDefault();onSave(reason)}}><label>Reason
      <textarea required minLength={8} maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/></label>
      {error && <p role="alert">{error}</p>}
      <div className="ss-line"><button type="button" className="sc-button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="portal-primary" disabled={busy || reason.trim().length<8}>{busy?'Saving…':'Confirm changes'}</button></div>
    </form>
  </Modal>
}
function Editor({category,initial,version,service,canEdit,reload}:{category:SettingsCategory;initial:SettingValues;version:number;
  service:SystemSettingsService;canEdit:boolean;reload:()=>void}) {
  const [base,setBase]=useState(initial),[draft,setDraft]=useState(initial),[expected,setExpected]=useState(version)
  const [action,setAction]=useState<'save'|'reset'|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
  const lock=useRef(false),dirty=idsFor(category).some(id=>base[id]!==draft[id])
  useSettingsGuard(dirty)
  const reset=()=>{setDraft(base);setMessage('Unsaved changes cleared.');setError('')}
  async function save(reason:string) {
    if(lock.current || !action) return
    lock.current=true;setBusy(true);setError('')
    const values=Object.fromEntries(idsFor(category).map(id=>[id,draft[id]])) as Partial<SettingValues>
    const cmd:SettingsCommand={category,values,expectedVersion:expected,operation:crypto.randomUUID(),confirmed:true,reason,action}
    try {
      const result=await service.save(cmd,new AbortController().signal)
      setBase(result.values);setDraft(result.values);setExpected(result.version);setAction(null)
      setMessage(action==='reset'?'Settings reset to defaults.':'Settings saved.')
    } catch(e) {setError(e instanceof Error?e.message:'Unable to save settings.')} finally {lock.current=false;setBusy(false)}
  }
  const defaults=defaultSettings(),resetAvailable=idsFor(category).some(id=>base[id]!==defaults[id])
  return <GlassPanel interactive={false} className="ss-panel"><h3>Configuration values</h3>
    <p>Current saved values and draft changes are shown separately.</p>
    {version!==expected && <div role="alert">Configuration changed in another tab. <button className="sc-button" onClick={()=>{
      if(!dirty || window.confirm('Discard unsaved settings?')) {setBase(initial);setDraft(initial);setExpected(version);setError('');reload()}
    }}>Reload saved values</button></div>}
    {idsFor(category).map(id=>{const d=settingsCatalog[id];return <div className="ss-field" key={id}>
      <label>{d.label}<select disabled={!canEdit} value={String(draft[id])} onChange={e=>{
        const value=typeof d.default==='number'?Number(e.target.value):e.target.value
        setDraft({...draft,[id]:value});setMessage('')
      }}>{d.values.map(v=><option key={v} value={v}>{display(id,v)}</option>)}</select></label>
      <p>{d.description}</p><small>Saved · {display(id,base[id])} · {d.scope}{d.preview?' · Preview only':''}</small>
      {id==='numberFormat' && <small>Number preview · {new Intl.NumberFormat(String(draft[id])).format(12345.67)}</small>}
    </div>})}
    <p role="status">{dirty?'Unsaved changes':message||'All changes saved'}</p>
    {canEdit && <div className="ss-line">
      <button className="portal-primary" disabled={!dirty || version!==expected} onClick={e=>{e.currentTarget.focus();setError('');setAction('save')}}>Review and save</button>
      <button className="sc-button" disabled={!dirty} onClick={reset}>Reset unsaved changes</button>
      <button className="sc-button" disabled={!resetAvailable || dirty || version!==expected} onClick={e=>{e.currentTarget.focus();setError('');setAction('reset')}}>Restore defaults</button>
    </div>}
    {action && <Review category={category} previous={base} next={action==='reset'?defaults:draft} action={action}
      onClose={()=>setAction(null)} onSave={reason=>void save(reason)} busy={busy} error={error}/>}
  </GlassPanel>
}
function CategoryPage({category,service,revision,session}:{category:SettingsCategory;service:SystemSettingsService;revision:number;session:PortalSession}) {
  const load=useCallback((s:AbortSignal)=>service.category(category,s),[service,category])
  const {state,retry}=usePortalResource(load,revision,true)
  return <div className="ss-page"><SiteLink className="sc-button" href={root}>Back to settings</SiteLink>
    <header className="sc-heading"><h2>{settingsCategories[category].label}</h2><p>{settingsCategories[category].description}</p></header>
    <nav className="ss-line" aria-label="Settings categories">{categoryIds.map(id=>
      <SiteLink key={id} className="sc-button" aria-current={id===category?'page':undefined} href={root+'/'+id}>{settingsCategories[id].label}</SiteLink>)}</nav>
    {state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:!state.data?<p>Settings unavailable.</p>:
      settingsCategories[category].editable?<Editor category={category} initial={state.data.values} version={state.data.version}
        service={service} canEdit={hasPermission(session,'system-settings:edit')} reload={retry}/>:
      <GlassPanel interactive={false} className="ss-panel"><ReadOnly category={category}/></GlassPanel>}
  </div>
}
function HistoryPage({service,revision,preferences}:{service:SystemSettingsService;revision:number;preferences:SettingValues}) {
  const [category,setCategory]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[page,setPage]=useState(1)
  const load=useCallback((s:AbortSignal)=>service.history({category:isCategory(category)?category:undefined,from,to,page},s),[service,category,from,to,page])
  const {state,retry}=usePortalResource(load,revision)
  return <div className="ss-page"><SiteLink className="sc-button" href={root}>Back to settings</SiteLink>
    <header className="sc-heading"><h2>Configuration history</h2><p>Local demo changes, newest first. Filters use UTC dates. Display times use the administrative timezone.</p></header>
    <GlassPanel interactive={false} className="ss-panel"><div className="ss-line">
      <label>Category<select value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}}><option value="">All categories</option>
        {categoryIds.map(id=><option key={id} value={id}>{settingsCategories[id].label}</option>)}</select></label>
      <label>From UTC<input type="date" value={from} onChange={e=>{setFrom(e.target.value);setPage(1)}}/></label>
      <label>To UTC<input type="date" value={to} onChange={e=>{setTo(e.target.value);setPage(1)}}/></label>
    </div>
    {from && to && from>to?<p role="alert">The end date must follow the start date.</p>:
      state.status!=='success'?<ResourceStatus status={state.status} retry={retry}/>:!state.data.items.length?<p>No recorded configuration changes.</p>:<>
        {state.data.items.map(e=><article className="ss-history" key={e.id}><strong>{settingsCatalog[e.setting].label}</strong>
          <p>{display(e.setting,e.previous)} → {display(e.setting,e.next)}</p><small>{e.action} · v{e.version} · {e.actor} ·
            <time dateTime={e.at} title={e.at}> {adminDate(e.at,preferences)} · {new Intl.DateTimeFormat('en-GB',{
              timeZone:preferences.timeZone,hour:'2-digit',minute:'2-digit'}).format(new Date(e.at))} · {preferences.timeZone}</time></small>
          <details><summary>Event details</summary><p>{e.reason}</p><small>{e.id}</small></details></article>)}
        <div className="ss-line"><span>Page {state.data.page} of {state.data.pages}</span>
          <button className="sc-button" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button>
          <button className="sc-button" disabled={page>=state.data.pages} onClick={()=>setPage(page+1)}>Next</button></div></>}
    </GlassPanel></div>
}
export function SystemSettingsPages({path,service,session,revision}:{path:string;service:SystemSettingsService;session:PortalSession;revision:number}) {
  const id=path.slice(root.length+1)
  if(path===root) return <Overview service={service} session={session} revision={revision}/>
  if(id==='history') return hasPermission(session,'system-settings:history:view')?<HistoryPage service={service} revision={revision} preferences={settingsPreferences(session)}/>:<p>History access denied.</p>
  if(id==='financial' && !hasPermission(session,'financial-oversight:view')) return <p>Financial configuration access denied.</p>
  if(isCategory(id)) return <CategoryPage key={id} category={id} service={service} session={session} revision={revision}/>
  return <p>Settings category unavailable. <SiteLink href={root}>Back to settings</SiteLink></p>
}
