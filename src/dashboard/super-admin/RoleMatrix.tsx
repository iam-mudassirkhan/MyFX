import { useState } from 'react'
import { catalog, resourceNames, actionNames, allowedScopes, type CatalogResource, type Grant, type StaffCategory, type RoleScope } from './roleCatalog'

export function RoleMatrix({grants,category,editable=false,locked=false,onChange}:{
  grants:readonly Grant[];category:StaffCategory|'owner';editable?:boolean;locked?:boolean;onChange?:(grants:Grant[])=>void
}) {
  const [search,setSearch]=useState('')
  const term=search.trim().toLowerCase()
  const resources=(Object.keys(resourceNames) as CatalogResource[]).filter(r=>
    !term || resourceNames[r].toLowerCase().includes(term) || catalog.some(p=>p.resource===r && (p.key.includes(term) || p.description.toLowerCase().includes(term))))
  function toggle(key:Grant['key'],scope:RoleScope,checked:boolean) {
    if(!onChange) return
    const next=grants.filter(g=>g.key!==key)
    onChange(checked?[...next,{key,scope}]:next)
  }
  return <div className="role-matrix">
    <label className="role-search">Search resources<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Resource or action"/></label>
    <p className="sc-note">Expand a resource to inspect its supported actions. Locked actions cannot be configured. Unsupported actions are unavailable.</p>
    {!resources.length && <p>No matching resources.</p>}
    {resources.map(resource=><details className="role-resource" key={resource} open={resource==='clients'||!!term}>
      <summary>{resourceNames[resource]} <small>{grants.filter(g=>g.key.startsWith(resource+':')).length} granted</small></summary>
      <div className="role-matrix-scroll" tabIndex={0} role="region" aria-label={resourceNames[resource]+' permission matrix'}>
        <table aria-label={resourceNames[resource]+' actions'}>
          <thead><tr>{catalog.filter(p=>p.resource===resource).map(p=><th key={p.key} scope="col">{actionNames[p.action]}</th>)}</tr></thead>
          <tbody><tr>{catalog.filter(p=>p.resource===resource).map(p=>{
            const current=grants.find(g=>g.key===p.key)
            const scopes=category==='owner'?[]:allowedScopes(p,category)
            const can=editable && scopes.length>0
            const state=!p.configurable?'Locked'+(current?' · Granted':''):locked?(current?'Granted · Locked':'Not granted · Locked'):
              !scopes.length && category!=='owner'?'Unsupported':current?'Granted':'Not granted'
            return <td key={p.key} data-label={actionNames[p.action]}>
              {can?<label className="role-check"><input type="checkbox" aria-label={p.key} checked={!!current}
                onChange={e=>toggle(p.key,current?.scope ?? scopes[0],e.target.checked)}/>{current?'Granted':'Not granted'}</label>:
                <span className={'role-state '+(current?'granted':'')}>{state}</span>}
              <div className="role-cell-scope">{can && current && scopes.length>1?<select aria-label={p.key+' scope'} value={current.scope}
                onChange={e=>toggle(p.key,e.target.value as RoleScope,true)}>{scopes.map(s=><option key={s} value={s}>{s}</option>)}</select>:
                current?.scope ?? (can?'No scope':'Unavailable')}</div>
              <small>{p.description} {p.restriction ?? ''}{p.dependencies.length>0 && <> Requires {p.dependencies.join(', ')}.</>}</small>
            </td>
          })}</tr></tbody>
        </table>
      </div>
    </details>)}
  </div>
}
