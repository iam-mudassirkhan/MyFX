import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createClientAdministration}=await import('../src/dashboard/super-admin/clientAdministration.ts')
const {createSalesTeam,salesMetrics}=await import('../src/dashboard/super-admin/salesTeam.ts')
const {salesStoreKey,salesTransition}=await import('../src/dashboard/super-admin/salesRoster.ts')
const permissions=['platform:view','clients:view','clients:assign','clients:history:view','sales-team:view',
  'sales-team:invite','sales-team:edit','sales-team:manage-status','sales-team:assign','sales-team:history:view']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal
const directory=createClientDirectory(session,demoServices)
const clients=createClientAdministration(session,directory,()=>window.localStorage,()=>{})
const sales=createSalesTeam(session,clients)
const list=()=>sales.list({},signal)
const initial=await list()
assert.equal(initial.total,3)
assert.equal(initial.summary.active,3)
assert.equal(initial.summary.shared,1)
assert.equal(initial.summary.simulated,24)
assert.equal(initial.summary.unassigned,25)
assert.equal(initial.items[0].id,'demo-sales_agent')
assert.equal(initial.items[0].source,'registered')
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  const denied=createSalesTeam({...session,role},clients)
  await assert.rejects(denied.list({},signal),/access/)
  await assert.rejects(denied.invite({operationId:randomUUID(),name:'No Access',email:'no@example.com'},signal),/access/)
}
await assert.rejects(createSalesTeam({...session,user:{id:'other'}},clients).list({},signal))
await assert.rejects(createSalesTeam({...session,permissions:['platform:view']},clients).list({},signal))
await assert.rejects(createSalesTeam({...session,permissions:['platform:view','sales-team:view']},clients).invite(
  {operationId:randomUUID(),name:'No Access',email:'no@example.com'},signal))
const inviteOp=randomUUID()
const invited=await sales.invite({operationId:inviteOp,name:'Demo Invite',email:'demo.invite@example.com',reason:'Team review'},signal)
assert.equal(invited.status,'pending')
assert.equal(invited.source,'simulated')
await assert.rejects(sales.invite({operationId:randomUUID(),name:'Duplicate',email:'DEMO.INVITE@example.com'},signal),/already/)
await assert.rejects(sales.invite({operationId:inviteOp,name:'Duplicate',email:'other@example.com'},signal),/submitted/)
await assert.rejects(sales.invite({operationId:randomUUID(),name:'Bad Email',email:'real@company.com'},signal))
let version=invited.version
const change=async command=>{const r=await sales.commit(invited.id,{...command,operationId:randomUUID(),expectedVersion:version},signal);version=r.version;return r}
await change({action:'resend'})
await assert.rejects(change({action:'status',status:'active',reason:''}),/reason/)
await change({action:'status',status:'active',reason:'Simulated acceptance'})
await assert.rejects(change({action:'status',status:'cancelled',reason:'Invalid transition'}),/Invalid/)
await change({action:'edit',name:'Updated Invite'})
await assert.rejects(sales.commit(invited.id,{action:'edit',name:'Stale Name',operationId:randomUUID(),expectedVersion:0},signal),/changed/)
assert.equal((await createSalesTeam(session,clients).detail(invited.id,signal)).representative.name,'Updated Invite')
assert.equal(await sales.detail('unknown',signal),null)
assert.equal(salesTransition('suspended','restricted'),false)
assert.equal((await sales.list({search:'updated invite',status:'active'},signal)).total,1)
assert.equal((await sales.list({assignment:'unassigned',sort:'name',direction:'desc',size:10},signal)).total,4)
assert.equal((await sales.list({search:'no match'},signal)).total,0)
await assert.rejects(sales.commit('demo-super_admin',{action:'edit',name:'Protected',expectedVersion:0,operationId:randomUUID()},signal),/unavailable/)
const deniedAssignment=createSalesTeam({...session,permissions:permissions.filter(p=>p!=='clients:assign')},clients)
await assert.rejects(deniedAssignment.assign({representativeId:invited.id,clientId:'demo-client',remove:false,
  expectedVersion:0,expectedRepresentative:null,operationId:randomUUID()},signal),/access/)
const pending=await sales.invite({operationId:randomUUID(),name:'Pending Demo',email:'pending.demo@example.com'},signal)
await assert.rejects(sales.assign({representativeId:pending.id,clientId:'demo-client',remove:false,
  expectedVersion:0,expectedRepresentative:null,operationId:randomUUID()},signal),/ineligible/)
await sales.commit(pending.id,{action:'status',status:'cancelled',reason:'Invitation withdrawn',
  expectedVersion:pending.version,operationId:randomUUID()},signal)
await assert.rejects(sales.commit(pending.id,{action:'status',status:'active',reason:'Invalid transition',
  expectedVersion:pending.version+1,operationId:randomUUID()},signal),/Invalid/)
const id='demo-client'
records.set('foxnance.demo-kyc.v1.demo-client',JSON.stringify({version:1,ownerId:id,status:'approved',draft:null,requests:[]}))
await demoServices.withdrawals.submit(id,{accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'},randomUUID(),signal)
const snapshot=async()=>structuredClone({
  accounts:await demoServices.accounts.list(id,signal),funds:await demoServices.withdrawals.accounts(id,signal),
  history:await demoServices.history.list(id,{},signal),kyc:await demoServices.verification.current(id,signal),
  partner:await demoServices.partner.read(id,signal),profile:await demoServices.workspace.profile.get(id,signal),
  financial:records.get('foxnance.demo-financial.v1.'+id)})
const before=await snapshot()
assert.ok(before.funds.some(a=>a.funds.reserved.minor===10000))
const assignment=async(rep,remove=false,extra={})=>{
  const state=await clients.state(id,signal)
  return sales.assign({representativeId:rep,clientId:id,remove,expectedVersion:state.version,
    expectedRepresentative:state.representative,operationId:randomUUID(),...extra},signal)
}
await assignment(invited.id)
assert.equal((await clients.state(id,signal)).representative,invited.id)
assert.equal((await sales.assigned(invited.id,{},signal)).total,1)
assert.equal((await sales.detail(invited.id,signal)).metrics.assigned,1)
await assert.rejects(assignment(invited.id),/unchanged/)
await assignment('sample-sales-02')
assert.equal((await sales.assigned(invited.id,{},signal)).total,0)
assert.equal((await clients.list({representative:'sample-sales-02'},signal)).total,1)
const rep2=await sales.detail('sample-sales-02',signal)
await sales.commit('sample-sales-02',{action:'status',status:'suspended',reason:'Review pending',operationId:randomUUID(),expectedVersion:rep2.representative.version},signal)
assert.equal((await clients.state(id,signal)).representative,'sample-sales-02')
assert.equal((await clients.state(id,signal)).representativeInfo.status,'suspended')
await assert.rejects(clients.commit('sample-client-001',{action:'assign',representative:'sample-sales-02',operationId:randomUUID(),expectedVersion:0},signal),/ineligible/)
await assert.rejects(assignment('unknown'),/unavailable/)
await assert.rejects(assignment('demo-sales_agent',false,{expectedVersion:0}),/changed/)
await assignment('sample-sales-02',true)
assert.equal((await clients.state(id,signal)).representative,null)
assert.ok((await sales.history('sample-sales-02',signal)).some(e=>e.action==='assignment' && e.clientReference))
assert.ok((await sales.history(invited.id,signal)).some(e=>e.action==='status'))
assert.equal(salesMetrics([{id:'x',source:'simulated',verification:'approved',activeLive:null},
  {id:'x',source:'simulated',verification:'approved',activeLive:null}]).unknownLive,1)
assert.deepEqual(await snapshot(),before)
for(let i=0;i<12;i++) await sales.invite({operationId:randomUUID(),name:'Paging Demo '+i,email:'paging.'+i+'@example.com'},signal)
const first=await sales.list({sort:'name',direction:'asc',size:10,page:1},signal)
const second=await sales.list({sort:'name',direction:'asc',size:10,page:2},signal)
assert.equal(first.pages,2)
assert.equal(new Set([...first.items,...second.items].map(r=>r.id)).size,17)
const concurrent=await Promise.allSettled([1,2].map(i=>sales.commit('sample-sales-03',{
  action:'edit',name:'Concurrent '+i,expectedVersion:0,operationId:randomUUID()},signal)))
assert.equal(concurrent.filter(r=>r.status==='fulfilled').length,1)
assert.equal(concurrent.filter(r=>r.status==='rejected').length,1)
const raw=records.get(salesStoreKey)
records.set(salesStoreKey,'{bad')
await assert.rejects(list(),/invalid/)
records.set(salesStoreKey,raw)
const broken=createSalesTeam(session,clients,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}}))
await assert.rejects(broken.invite({operationId:randomUUID(),name:'Fail Save',email:'fail@example.com'},signal),/saved/)
const unavailable=createSalesTeam(session,clients,()=>null)
await assert.rejects(unavailable.list({},signal),/unavailable/)
console.log('PASS Sales permissions, lifecycle, shared assignments, metrics, storage and financial invariants')
