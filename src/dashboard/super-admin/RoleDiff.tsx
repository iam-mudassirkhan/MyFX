import type { RoleTemplate } from './roleManagement'
import { compareGrants, type Grant } from './roleCatalog'

export function PermissionDiff({before,after}:{before:readonly Grant[];after:readonly Grant[]}) {
  const diff=compareGrants(before,after)
  return <div className="role-diff">
    <div><h4>Added permissions</h4>{diff.added.length?<ul>{diff.added.map(g=><li key={g.key}>{g.key} · {g.scope}</li>)}</ul>:<p>None</p>}</div>
    <div><h4>Removed permissions</h4>{diff.removed.length?<ul>{diff.removed.map(g=><li key={g.key}>{g.key} · {g.scope}</li>)}</ul>:<p>None</p>}</div>
    <div><h4>Scope changes</h4>{diff.scopes.length?<ul>{diff.scopes.map(g=><li key={g.key}>{g.key} · {g.from} → {g.to}</li>)}</ul>:<p>None</p>}</div>
  </div>
}
export type RoleProfile=Omit<RoleTemplate,'history'>
