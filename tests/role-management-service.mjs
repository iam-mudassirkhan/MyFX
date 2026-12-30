import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createClientAdministration}=await import('../src/dashboard/super-admin/clientAdministration.ts')
const {createSalesTeam}=await import('../src/dashboard/super-admin/salesTeam.ts')
const {createAdministratorManagement}=await import('../src/dashboard/super-admin/administratorManagement.ts')
const {createRoleManagement,roleStoreKey}=await import('../src/dashboard/super-admin/roleManagement.ts')
const {validateGrants,compareGrants,scopeAllows,catalog}=await import('../src/dashboard/super-admin/roleCatalog.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const permissions=['platform:view','roles:view','roles:create','roles:edit','roles:assign','roles:manage-status','roles:history:view',
  'admins:view','admins:invite','admins:edit','admins:manage-status','admins:assign-role','admins:history:view',
  'sales-team:view','sales-team:invite','sales-team:edit','sales-team:manage-status','sales-team:assign','sales-team:history:view',
  'clients:view','clients:assign','clients:history:view']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const original=structuredClone(session)
const signal=new AbortController().signal
const directory=createClientDirectory(session,demoServices)
const clients=createClientAdministration(session,directory,()=>window.localStorage,()=>{})
const sales=createSalesTeam(session,clients)
const admins=createAdministratorManagement(session,()=>window.localStorage,()=>{})
const roles=createRoleManagement(session,admins,sales,()=>window.localStorage,()=>{})
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  const denied=createRoleManagement({...session,role},admins,sales)
  await assert.rejects(denied.list({},signal),/access/)
  assert.equal(hasPermission({...session,role},'roles:edit'),false)
}
assert.equal(hasPermission(session,'unknown:manage'),false)
await assert.rejects(createRoleManagement({...session,user:{id:'other'}},admins,sales).list({},signal))
await assert.rejects(createRoleManagement({...session,permissions:['platform:view','roles:view']},admins,sales)
  .create({operationId:randomUUID(),name:'Denied',description:'Denied role',category:'admin',grants:[],reason:'Test'},signal))
const clientId='demo-client'
records.set('foxnance.demo-kyc.v1.demo-client',JSON.stringify({version:1,ownerId:clientId,status:'approved',draft:null,requests:[]}))
await demoServices.withdrawals.submit(clientId,{accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'},randomUUID(),signal)
const financialSnapshot=async()=>structuredClone({accounts:await demoServices.accounts.list(clientId,signal),
  funds:await demoServices.withdrawals.accounts(clientId,signal),history:await demoServices.history.list(clientId,{},signal),
  kyc:await demoServices.verification.current(clientId,signal),partner:await demoServices.partner.read(clientId,signal),
  profile:await demoServices.workspace.profile.get(clientId,signal),financial:records.get('foxnance.demo-financial.v1.'+clientId)})
const financialBefore=await financialSnapshot()
assert.ok(financialBefore.funds.some(a=>a.funds.reserved.minor===10000))
const initial=await roles.list({},signal)
assert.equal(initial.total,4)
assert.equal(initial.summary.assigned,13)
assert.equal(new Set(catalog.map(p=>p.key)).size,catalog.length)
const view={key:'clients:view',scope:'assigned'}
assert.equal(validateGrants([view],'sales'),null)
assert.ok(validateGrants([{...view,scope:'platform'}],'sales'))
assert.ok(validateGrants([{key:'transactions:delete',scope:'platform'}],'admin'))
assert.ok(validateGrants([{key:'withdrawals:approve',scope:'platform'}],'admin'))
assert.ok(validateGrants([{key:'roles:manage',scope:'platform'}],'admin'))
assert.ok(validateGrants([{key:'clients:edit',scope:'assigned'}],'admin'))
assert.equal(scopeAllows('assigned',{ownerId:'a',assignedStaffIds:['b']},'a'),false)
assert.equal(scopeAllows('assigned',{assignedStaffIds:['b']},'b'),true)
assert.deepEqual(compareGrants([view],[{...view,scope:'platform'}]).scopes,[{key:'clients:view',from:'assigned',to:'platform'}])
const input={operationId:randomUUID(),name:'Sales Review',description:'Scoped sales preview',category:'sales',grants:[view],reason:'Initial review'}
const id=await roles.create(input,signal)
await assert.rejects(roles.create({...input,operationId:randomUUID(),name:' sales   review '},signal),/already/)
await assert.rejects(roles.create({...input,operationId:randomUUID(),name:'Escalation',grants:[{...view,scope:'platform'}]},signal),/Unsupported/)
await assert.rejects(roles.create({...input,operationId:randomUUID(),name:'Owner Copy',category:'admin',duplicateOf:'super-admin',grants:[]},signal),/cannot/)
await assert.rejects(roles.commit('super-admin',{action:'status',active:false,expectedVersion:0,operationId:randomUUID(),reason:'Test change'},signal),/protected/)
await assert.rejects(roles.commit('operations',{action:'edit',name:'Changed',description:'Changed role',grants:[],expectedVersion:0,operationId:randomUUID(),reason:'Test'},signal),/protected/)
const copy=await roles.create({operationId:randomUUID(),name:'Operations Copy',description:'Operations preview',category:'admin',
  duplicateOf:'operations',grants:[{key:'clients:view',scope:'platform'}],reason:'Copy for review'},signal)
const assignedAdmins={...admins,async list(q,signal) {
  const result=await admins.list(q,signal)
  return {...result,items:result.items.map(a=>a.id==='demo-admin'?{...a,template:copy}:a)}
}}
const guarded=createRoleManagement(session,assignedAdmins,sales)
await assert.rejects(guarded.commit(copy,{action:'status',active:false,expectedVersion:1,
  operationId:randomUUID(),reason:'Unsafe pause'},signal),/Reassign active staff/)
await roles.commit(copy,{action:'edit',name:'Operations Copy',description:'Operations preview',
  grants:[{key:'clients:view',scope:'assigned'}],expectedVersion:1,operationId:randomUUID(),reason:'Limit scope'},signal)
assert.deepEqual((await roles.history(copy,signal))[0].diff.scopes,[{key:'clients:view',from:'platform',to:'assigned'}])
const preview=await roles.assignmentPreview(id,'demo-sales_agent',signal)
assert.equal(preview.previewOnly,true)
await assert.rejects(roles.assignmentPreview(id,'demo-admin',signal),/ineligible/)
await assert.rejects(roles.assignmentPreview(id,'demo-client',signal),/ineligible/)
await assert.rejects(roles.assignmentPreview('super-admin','demo-sales_agent',signal),/ineligible/)
assert.equal((await roles.evaluatePreview(id,'clients:view','demo-sales_agent',{assignedStaffIds:['demo-sales_agent']},signal)).allowed,true)
assert.equal((await roles.evaluatePreview(id,'clients:view','demo-sales_agent',{assignedStaffIds:['other']},signal)).allowed,false)
assert.equal((await roles.evaluatePreview(id,'withdrawals:approve','demo-sales_agent',{},signal)).allowed,false)
await roles.commit(id,{action:'edit',name:'Sales Review Updated',description:'Scoped sales preview',grants:[view,
  {key:'reports:view',scope:'assigned'}],expectedVersion:1,operationId:randomUUID(),reason:'Review reporting'},signal)
await assert.rejects(roles.commit(id,{action:'status',active:false,expectedVersion:1,operationId:randomUUID(),reason:'Stale update'},signal),/changed/)
const op=randomUUID()
await roles.commit(id,{action:'status',active:false,expectedVersion:2,operationId:op,reason:'Pause preview'},signal)
await assert.rejects(roles.commit(id,{action:'status',active:true,expectedVersion:3,operationId:op,reason:'Duplicate operation'},signal),/submitted/)
assert.equal((await roles.effectivePreview(id,signal)).grants.length,0)
await assert.rejects(roles.assignmentPreview(id,'demo-sales_agent',signal),/ineligible/)
assert.equal((await roles.history(id,signal)).length,3)
assert.equal((await createRoleManagement(session,admins,sales).get(copy,signal)).name,'Operations Copy')
assert.deepEqual(session,original)
assert.deepEqual(await financialSnapshot(),financialBefore)
for(let n=0;n<12;n++) await roles.create({operationId:randomUUID(),name:'Pagination '+String(n).padStart(2,'0'),
  description:'Directory test template',category:'admin',grants:[],reason:'Directory test'},signal)
const first=await roles.list({search:'Pagination',sort:'name',direction:'desc',size:10,page:1},signal)
const second=await roles.list({search:'Pagination',sort:'name',direction:'desc',size:10,page:2},signal)
assert.equal(first.total,12)
assert.equal(first.items.length,10)
assert.equal(first.items[0].name,'Pagination 11')
assert.equal(second.items.length,2)
assert.equal(second.items[1].name,'Pagination 00')
assert.equal((await roles.list({kind:'custom',status:'inactive'},signal)).total,1)
const raw=records.get(roleStoreKey)
records.set(roleStoreKey,'{bad')
await assert.rejects(roles.list({},signal),/invalid/)
records.set(roleStoreKey,raw)
const broken=createRoleManagement(session,admins,sales,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}}),()=>{})
await assert.rejects(broken.create({...input,operationId:randomUUID(),name:'Write failure'},signal),/saved/)
console.log('PASS role catalog, authorization, scope, lifecycle, assignments, history and persistence')
