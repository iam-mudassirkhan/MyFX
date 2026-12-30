import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createClientAdministration,csvCell}=await import('../src/dashboard/super-admin/clientAdministration.ts')
const permissions=['platform:view','clients:view','clients:manage-status','clients:notes:view','clients:notes:create','clients:assign','clients:history:view','clients:export']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal
const directory=createClientDirectory(session,demoServices)
const admin=createClientAdministration(session,directory,()=>window.localStorage,()=>{})
const id='demo-client', sample='sample-client-001'
records.set('foxnance.demo-kyc.v1.demo-client',JSON.stringify({version:1,ownerId:id,status:'approved',draft:null,requests:[]}))
await demoServices.withdrawals.submit(id,{accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'},randomUUID(),signal)
const snapshot=async()=>structuredClone({
  accounts:await demoServices.accounts.list(id,signal),funds:await demoServices.withdrawals.accounts(id,signal),
  history:await demoServices.history.list(id,{},signal),kyc:await demoServices.verification.current(id,signal),
  partner:await demoServices.partner.read(id,signal),profile:await demoServices.workspace.profile.get(id,signal),
  financial:records.get('foxnance.demo-financial.v1.'+id),
})
const before=await snapshot()
assert.ok(before.funds.some(a=>a.funds.reserved.minor===10000))
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  const denied=createClientAdministration({...session,role},directory,()=>window.localStorage)
  await assert.rejects(denied.state(id,signal))
  await assert.rejects(denied.export({},signal))
}
await assert.rejects(createClientAdministration({...session,user:{id:'unknown'}},directory,()=>window.localStorage).state(id,signal))
await assert.rejects(createClientAdministration({...session,permissions:['platform:view','clients:view']},directory,()=>window.localStorage).commit(id,{action:'note',operationId:randomUUID(),expectedVersion:0,text:'No access'},signal))
let version=0
const commit=async command=>{const result=await admin.commit(id,{...command,operationId:randomUUID(),expectedVersion:version},signal);version=result.version}
await assert.rejects(commit({action:'status',status:'suspended',reason:'  '}))
await commit({action:'status',status:'restricted',reason:'Review requested'})
await commit({action:'status',status:'suspended',reason:'Review pending'})
await assert.rejects(commit({action:'status',status:'restricted',reason:'Invalid transition'}))
await commit({action:'status',status:'active',reason:'Review complete'})
await assert.rejects(admin.commit(id,{action:'note',operationId:randomUUID(),expectedVersion:0,text:'Stale note'},signal),/changed/)
await assert.rejects(commit({action:'note',text:'  '}))
const op=randomUUID()
await admin.commit(id,{action:'note',operationId:op,expectedVersion:version,text:'<script>plain text</script>'},signal);version++
await assert.rejects(admin.commit(id,{action:'note',operationId:op,expectedVersion:version,text:'Duplicate'},signal),/already/)
await commit({action:'assign',representative:'demo-sales_agent'})
await assert.rejects(commit({action:'assign',representative:'demo-sales_agent'}))
await assert.rejects(commit({action:'assign',representative:'demo-client'}))
await commit({action:'assign',representative:'sample-sales-02'})
assert.equal((await admin.list({representative:'sample-sales-02'},signal)).total,1)
await commit({action:'assign',representative:null})
assert.equal((await admin.notes(id,signal))[0].author,session.user.id)
assert.equal((await admin.notes(sample,signal)).length,0)
assert.equal((await admin.history(id,signal)).length,version)
assert.ok(!(await admin.history(id,signal)).some(e=>JSON.stringify(e).includes('<script>')))
await assert.rejects(admin.export({},signal,randomUUID(),'leads'),/requires approval/)
const exportId=randomUUID()
const exported=await admin.export({page:2,size:10},signal,exportId)
await assert.rejects(admin.export({},signal,exportId),/already recorded/)
assert.equal(exported.count,25)
assert.ok(!exported.csv.includes('client@foxnance.com') && !exported.csv.includes('<script>'))
assert.equal((await admin.export({search:'no-matches'},signal)).count,0)
assert.equal(csvCell('=1+1'),'"\'=1+1"')
assert.equal(csvCell('a,"b"\nc'),'"a,""b""\nc"')
assert.deepEqual(await snapshot(),before)
records.set('foxnance.demo-client-administration.v1.'+sample,'{bad')
await assert.rejects(admin.state(sample,signal),/invalid/)
const broken=createClientAdministration(session,directory,()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}}))
await assert.rejects(broken.commit(id,{action:'note',operationId:randomUUID(),expectedVersion:0,text:'Test note'},signal),/saved/)
console.log('Administrative permissions, transitions, notes, assignments, export, persistence and financial invariants passed')
