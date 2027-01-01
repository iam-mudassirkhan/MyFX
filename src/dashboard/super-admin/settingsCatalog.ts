export const settingsCategories = {
  general: { label:'General', description:'Defaults for the Super Admin workspace.', editable:true },
  regional: { label:'Regional Preferences', description:'Administrative display formats and timezone.', editable:true },
  operational: { label:'Operational Preferences', description:'Defaults for new report configurations.', editable:true },
  notifications: { label:'Notification Preferences', description:'Preview administrative alert preferences.', editable:true },
  security: { label:'Security & Access', description:'Authentication and permission boundaries.', editable:false },
  financial: { label:'Financial Configuration', description:'Read-only demonstration financial rules.', editable:false },
  integrations: { label:'Integrations', description:'Connection availability and system information.', editable:false },
} as const
export type SettingsCategory = keyof typeof settingsCategories
export const categoryIds = Object.keys(settingsCategories) as SettingsCategory[]
export const isCategory = (id:string):id is SettingsCategory => Object.hasOwn(settingsCategories,id)

type Definition = { category:SettingsCategory; label:string; description:string; values:readonly (string|number)[];
  default: string|number; editable:boolean; preview:boolean; permission:'system-settings:edit'; scope:string }
export const settingsCatalog = {
  directorySize: { category:'general', label:'Default client directory rows', description:'Initial page size when no directory selection has been saved.',
    values:[10,25,50], default:10, editable:true, preview:false, permission:'system-settings:edit', scope:'Super Admin client directory' },
  timeZone: { category:'regional', label:'Administrative timezone', description:'Display timezone for administrative timestamps. Stored times remain UTC.',
    values:['UTC','Europe/London','America/New_York','Asia/Dubai'], default:'UTC', editable:true, preview:false, permission:'system-settings:edit', scope:'Super Admin display' },
  dateFormat: { category:'regional', label:'Date format', description:'Date presentation in administrative history and supported directory dates.',
    values:['medium','iso'], default:'medium', editable:true, preview:false, permission:'system-settings:edit', scope:'Super Admin display' },
  numberFormat: { category:'regional', label:'Number format', description:'Number presentation preview. Financial precision and currencies remain unchanged.',
    values:['en-US','en-GB'], default:'en-US', editable:true, preview:true, permission:'system-settings:edit', scope:'Display preview only' },
  reportPreset: { category:'operational', label:'Default report period', description:'Initial date preset for a new platform report. Existing selections are preserved.',
    values:['Last 30 Days','Today','Last 7 Days','This Month'], default:'Last 30 Days', editable:true, preview:false, permission:'system-settings:edit', scope:'New Super Admin report configurations' },
  alertPreference: { category:'notifications', label:'Administrative alert preview', description:'Preview preference only. This does not change notification delivery or client preferences.',
    values:['All alerts','Important and critical'], default:'All alerts', editable:true, preview:true, permission:'system-settings:edit', scope:'Notification preview only' },
} as const satisfies Record<string,Definition>
export type SettingId = keyof typeof settingsCatalog
export type SettingValues = { [K in SettingId]: typeof settingsCatalog[K]['values'][number] }
export const settingIds = Object.keys(settingsCatalog) as SettingId[]
export const defaultSettings = ():SettingValues => Object.fromEntries(settingIds.map(id=>[id,settingsCatalog[id].default])) as SettingValues
export function validateSettings(category:SettingsCategory,values:Partial<SettingValues>):void {
  if(!isCategory(category) || !values || typeof values!=='object' || Array.isArray(values) || !Object.keys(values).length)
    throw Error('Choose supported settings to change.')
  for(const [key,value] of Object.entries(values)) {
    if(!Object.hasOwn(settingsCatalog,key)) throw Error('Unknown or protected setting.')
    const d=settingsCatalog[key as SettingId]
    if(d.category!==category || !d.editable || !(d.values as readonly unknown[]).includes(value))
      throw Error('Invalid value for '+d.label+'.')
  }
}
export function adminDate(value:string, prefs:Pick<SettingValues,'timeZone'|'dateFormat'>) {
  // Date-only source values have no timezone and must retain their calendar date.
  const date=new Date(value)
  if(!Number.isFinite(date.getTime())) return value
  const zone=/^\d{4}-\d{2}-\d{2}$/.test(value)?'UTC':prefs.timeZone
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date)
  if(prefs.dateFormat==='iso') {
    const part=(type:string)=>parts.find(p=>p.type===type)?.value
    return [part('year'),part('month'),part('day')].join('-')
  }
  return new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'short',day:'numeric',year:'numeric'}).format(date)
}
