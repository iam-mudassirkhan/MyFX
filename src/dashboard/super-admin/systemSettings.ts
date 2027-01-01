import type { Permission, PortalSession } from '../domain'
import { demoProfile } from '../demoProfile'
import { hasPermission } from '../permissions'
import { browserMockStorage, readMockRecord, writeMockRecord, withMockLock, type MockStoragePort } from '../mockStorage'
import { categoryIds, defaultSettings, isCategory, settingIds, settingsCatalog, validateSettings,
  type SettingId, type SettingsCategory, type SettingValues } from './settingsCatalog'

export const settingsKey='foxnance.demo-system-settings.v1'
export const settingsEvent='foxnance:system-settings-changed'
export type SettingsChange={id:string;operation:string;category:SettingsCategory;setting:SettingId;
  previous:string|number;next:string|number;actor:string;at:string;version:number;reason:string;action:'save'|'reset'}
type Store={schema:1;version:number;values:SettingValues;history:SettingsChange[];operations:string[]}
export type SettingsCommand={category:SettingsCategory;values:Partial<SettingValues>;expectedVersion:number;
  operation:string;confirmed:boolean;reason:string;action:'save'|'reset'}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const actor=()=>demoProfile('SUPER_ADMIN').id
function authorize(session:PortalSession,p:Permission,signal?:AbortSignal) {
  signal?.throwIfAborted()
  if(session.kind!=='demo' || session.user.id!==actor() || !hasPermission(session,p)) throw Error('System settings access required.')
}
function empty():Store {return {schema:1,version:0,values:defaultSettings(),history:[],operations:[]}}
function read(storage:()=>MockStoragePort|null):Store {
  const {raw}=readMockRecord(storage,settingsKey)
  if(!raw) return empty()
  let s:Store
  try {s=JSON.parse(raw) as Store} catch {throw Error('Settings storage is invalid. Existing data has been preserved.')}
  if(!s || s.schema!==1 || !Number.isSafeInteger(s.version) || s.version<0 || !s.values ||
    Object.keys(s.values).length!==settingIds.length || !Array.isArray(s.history) || !Array.isArray(s.operations) ||
    s.operations.length!==s.version || new Set(s.operations).size!==s.operations.length ||
    s.operations.some(o=>typeof o!=='string'||!uuid.test(o))) throw Error('Settings storage is invalid. Existing data has been preserved.')
  for(const category of categoryIds) {
    const values=Object.fromEntries(settingIds.filter(id=>settingsCatalog[id].category===category).map(id=>[id,s.values[id]]))
    if(Object.keys(values).length) validateSettings(category,values)
  }
  if(new Set(s.history.map(e=>e?.id)).size!==s.history.length || s.history.some(e=>!e || !uuid.test(e.id) ||
    !s.operations.includes(e.operation) || !isCategory(e.category) || !Object.hasOwn(settingsCatalog,e.setting) ||
    settingsCatalog[e.setting].category!==e.category || e.actor!==actor() || !Number.isSafeInteger(e.version) ||
    e.version<1 || e.version>s.version || !Number.isFinite(Date.parse(e.at)) || new Date(e.at).toISOString()!==e.at ||
    typeof e.reason!=='string' || e.reason.length>300 || !['save','reset'].includes(e.action) ||
    !(settingsCatalog[e.setting].values as readonly unknown[]).includes(e.previous) ||
    !(settingsCatalog[e.setting].values as readonly unknown[]).includes(e.next)))
    throw Error('Settings history is invalid. Existing data has been preserved.')
  return s
}
// A failed read never repairs or clears storage. Consumers retain their code defaults.
export function settingsPreferences(session:PortalSession,storage:()=>MockStoragePort|null=browserMockStorage):SettingValues {
  try {authorize(session,'system-settings:view');return {...read(storage).values}} catch {return defaultSettings()}
}
export function createSystemSettings(session:PortalSession,storage:()=>MockStoragePort|null=browserMockStorage) {
  function load(signal:AbortSignal) {authorize(session,'system-settings:view',signal);return read(storage)}
  return {
    async overview(signal:AbortSignal) {const s=load(signal);return {values:{...s.values},version:s.version,
      updated:s.history.at(-1)?.at??null,categories:categoryIds.map(id=>({id,updated:s.history.slice().reverse().find(e=>e.category===id)?.at??null}))}},
    async category(id:string,signal:AbortSignal) {
      const s=load(signal)
      if(!isCategory(id)) return null
      if(id==='financial' && !hasPermission(session,'financial-oversight:view')) throw Error('Financial configuration access required.')
      return {id,values:{...s.values},version:s.version}
    },
    validate:validateSettings,
    async save(command:SettingsCommand,signal:AbortSignal) {
      authorize(session,'system-settings:edit',signal)
      return withMockLock(settingsKey,()=>{
        signal.throwIfAborted()
        const s=read(storage)
        if(!command || !isCategory(command.category) || !categoryIds.includes(command.category) ||
          !['save','reset'].includes(command.action) || !uuid.test(command.operation) || !command.confirmed)
          throw Error('Confirm a supported settings change.')
        if(s.operations.includes(command.operation)) throw Error('This operation was already submitted.')
        if(command.expectedVersion!==s.version) throw Error('Settings changed in another tab. Reload before saving.')
        const reason=typeof command.reason==='string'?command.reason.trim():''
        if(reason.length<8 || reason.length>300) throw Error('Enter a reason of 8–300 characters.')
        const values=command.action==='reset'?Object.fromEntries(settingIds.filter(id=>settingsCatalog[id].category===command.category)
          .map(id=>[id,settingsCatalog[id].default])):command.values
        validateSettings(command.category,values)
        const changed=Object.entries(values).filter(([id,value])=>s.values[id as SettingId]!==value)
        if(!changed.length) throw Error('There are no changes to save.')
        const version=s.version+1,at=new Date().toISOString()
        for(const [key,next] of changed) {
          const id=key as SettingId
          s.history.push({id:crypto.randomUUID(),operation:command.operation,category:command.category,setting:id,
            previous:s.values[id],next,actor:session.user.id,at,version,reason,action:command.action})
          Object.assign(s.values,{[id]:next})
        }
        s.version=version;s.operations.push(command.operation)
        writeMockRecord(readMockRecord(storage,settingsKey).port,settingsKey,s)
        if(typeof window!=='undefined') window.dispatchEvent(new Event(settingsEvent))
        return {values:{...s.values},version}
      })
    },
    async history(query:{category?:SettingsCategory;from?:string;to?:string;page?:number},signal:AbortSignal) {
      authorize(session,'system-settings:history:view',signal)
      const rows=read(storage).history.slice().reverse().filter(e=>(!query.category || e.category===query.category) &&
        (!query.from || e.at.slice(0,10)>=query.from) && (!query.to || e.at.slice(0,10)<=query.to))
      const pages=Math.max(1,Math.ceil(rows.length/10)),page=Math.min(pages,Math.max(1,Math.floor(query.page||1)))
      return {items:rows.slice((page-1)*10,page*10),total:rows.length,pages,page}
    },
  }
}
export type SystemSettingsService=ReturnType<typeof createSystemSettings>
