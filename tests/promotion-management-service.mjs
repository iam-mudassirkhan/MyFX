import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {createPromotionManagement}=await import('../src/dashboard/super-admin/promotionManagement.ts')
const {createPromotionService,eligibility,availability}=await import('../src/dashboard/promotions/service.ts')
const {readCampaignCatalog,campaignStoreKey}=await import('../src/dashboard/promotions/catalog.ts')
const {demoServices}=await import('../src/dashboard/demoServices.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const signal=new AbortController().signal,now=new Date('2026-12-25T12:00:00Z')
const permissions=['platform:view','promotions:view','promotions:create','promotions:edit','promotions:manage-status',
  'promotions:participations:view','promotions:history:view','approvals:review','approvals:view']
const session={role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const context={kyc:'required',activeLive:false,partner:false,currency:'USD'}
const client=createPromotionService({authorize:o=>o==='demo-client',context:async()=>context,clock:()=>now})
const services={...demoServices,promotions:client}
const make=(s=session,storage)=>createPromotionManagement(s,services,storage,()=>now)
const admin=make()
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN'])
  await assert.rejects(make({...session,role}).list({},signal),/access/)
for(const p of ['platform:view','promotions:view','promotions:create'])
  await assert.rejects(make({...session,permissions:permissions.filter(x=>x!==p)}).execute(
    {action:'create',operationId:randomUUID(),expectedVersion:0,reason:'Demo draft'},signal),/access/)
assert.equal(hasPermission(session,'promotions:unknown'),false)
await assert.rejects(make({...session,user:{id:'foreign'}}).list({},signal),/access/)
const initial=await admin.list({},signal)
assert.equal(initial.total,7);assert.equal(initial.summary.active,3)
assert.equal((await admin.list({status:'draft',size:10},signal)).total,1)
assert.equal((await admin.list({search:'missing'},signal)).total,0)
assert.equal((await admin.list({page:100},signal)).page,1)
assert.equal(await admin.detail('foreign',signal),null)
await assert.rejects(admin.list({from:'2027-01-01',to:'2026-01-01'},signal))
const fields={title:'Test campaign',description:'Illustrative demo campaign',category:'Welcome',artwork:'gift',
  start:'2026-12-01T00:00:00Z',end:'2027-12-31T23:59:59Z',visibility:'public',
  requirements:{},benefit:{kind:'recognition',description:'Non-financial demo recognition'},
  conditions:['Demonstration only.']}
const cmd=(action,version,id,extra={})=>({action,expectedVersion:version,id,operationId:randomUUID(),reason:'Review demo configuration',...extra})
const create=cmd('create',0,undefined,{fields})
const id=await admin.execute(create,signal)
await assert.rejects(admin.execute(create,signal),/submitted/)
assert.equal(await client.details('demo-client',id,signal),null)
assert.equal((await admin.detail(id,signal)).campaign.state,'draft')
await assert.rejects(admin.execute(cmd('publish',2,id),signal),/unavailable/)
async function act(action,extra={}) {
  const d=await admin.detail(id,signal)
  return admin.execute(cmd(action,d.version,id,extra),signal)
}
await act('edit',{fields:{...fields,title:'Updated campaign'}})
await act('request_review')
await assert.rejects(act('request_review'),/unavailable/)
await assert.rejects(make({...session,permissions:permissions.filter(x=>x!=='approvals:review')})
  .execute(cmd('approve_review',(await admin.detail(id,signal)).version,id),signal),/access/)
await act('approve_review')
assert.equal(await client.details('demo-client',id,signal),null)
await act('publish')
let view=await client.details('demo-client',id,signal)
assert.equal(view.availability,'active')
const request={campaignId:id,termsVersion:view.campaign.terms.version,accepted:true,requestId:randomUUID()}
const before=structuredClone({accounts:await demoServices.accounts.list('demo-client',signal),
  history:await demoServices.history.list('demo-client',{},signal),kyc:await demoServices.verification.current('demo-client',signal),
  holds:await demoServices.withdrawals.accounts('demo-client',signal),partner:await demoServices.partner.read('demo-client',signal)})
const p=await client.participate('demo-client',request,signal)
await assert.rejects(client.participate('demo-client',{...request,requestId:randomUUID()},signal))
assert.equal((await admin.participation(id,signal))[0].id,p.id)
const stale=cmd('pause',(await admin.detail(id,signal)).version,id)
await admin.execute(stale,signal)
await assert.rejects(admin.execute(cmd('cancel',stale.expectedVersion,id),signal),/changed/)
assert.equal((await client.details('demo-client',id,signal)).availability,'paused')
await assert.rejects(client.participate('demo-client',{...request,requestId:randomUUID()},signal))
await act('edit',{fields:{...fields,conditions:['Demonstration version two.'],requirements:{kycApproved:true}}})
const d=await admin.detail(id,signal)
assert.equal(d.terms.length,2)
assert.equal((await client.snapshot('demo-client',signal)).participations.find(x=>x.id===p.id).termsVersion,'demo-v1')
await act('request_review');await act('approve_review');await act('resume')
assert.equal((await client.details('demo-client',id,signal)).eligibility.state,'participating')
await act('cancel')
assert.equal(await client.details('demo-client',id,signal),null)
assert.equal((await client.participation('demo-client',p.id,signal)).participation.id,p.id)
assert.equal((await client.snapshot('demo-client',signal)).historicalCampaigns[0].id,id)
assert.equal(await client.participation('foreign',p.id,signal).catch(()=>null),null)
assert.equal(eligibility({...fields,requirements:{currency:'USD'}},'active',{...context,currency:'EUR'},null).state,'not_eligible')
assert.equal(eligibility({...fields,requirements:{activePartner:true}},'active',context,null).state,'not_eligible')
assert.equal(eligibility({...fields,requirements:{activeLiveAccount:true}},'active',context,null).state,'not_eligible')
assert.equal(eligibility({...fields,requirements:{kycApproved:true}},'active',context,null).state,'not_eligible')
assert.equal(eligibility({...fields,visibility:'hidden'},'active',context,null).state,'unavailable')
assert.equal(availability({...fields,state:'scheduled'},now),'active')
const copy=await admin.execute(cmd('duplicate',(await admin.detail(id,signal)).version,id),signal)
assert.notEqual(copy,id);assert.equal((await admin.detail(copy,signal)).campaign.state,'draft')
await assert.rejects(admin.execute(cmd('edit',(await admin.detail(copy,signal)).version,copy,
  {fields:{...fields,category:'Unknown'}}),signal))
await assert.rejects(admin.execute(cmd('edit',(await admin.detail(copy,signal)).version,copy,
  {fields:{...fields,start:'2030-01-01T00:00:00Z'}}),signal))
await assert.rejects(admin.execute(cmd('edit',(await admin.detail(copy,signal)).version,copy,
  {fields:{...fields,conditions:['<script>bad</script>']}}),signal))
await admin.execute(cmd('edit',(await admin.detail(copy,signal)).version,copy,
  {fields:{...fields,start:'2027-06-01T00:00:00Z',end:'2027-12-01T00:00:00Z'}}),signal)
for(const action of ['request_review','approve_review','publish']) {
  await admin.execute(cmd(action,(await admin.detail(copy,signal)).version,copy),signal)
}
assert.equal((await admin.detail(copy,signal)).effective,'scheduled')
assert.equal((await client.details('demo-client',copy,signal)).eligibility.state,'unavailable')
await assert.rejects(admin.execute(cmd('publish',(await admin.detail('archive',signal)).version,'archive'),signal),/unavailable/)
await assert.rejects(admin.execute(cmd('resume',(await admin.detail('archive',signal)).version,'archive'),signal),/unavailable/)
const raw=records.get(campaignStoreKey)
records.set(campaignStoreKey,'{"schema":1,"version":99}')
await assert.rejects(admin.list({},signal),/invalid/)
records.set(campaignStoreKey,raw)
const broken=make(session,()=>({getItem(){throw Error()},setItem(){throw Error()}}))
await assert.rejects(broken.list({},signal),/storage/)
const brokenWrite=make(session,()=>({getItem:k=>records.get(k)??null,setItem(){throw Error()}}))
await assert.rejects(brokenWrite.execute(cmd('cancel',(await admin.detail(copy,signal)).version,copy),signal),/save/)
assert.deepEqual({accounts:await demoServices.accounts.list('demo-client',signal),
  history:await demoServices.history.list('demo-client',{},signal),kyc:await demoServices.verification.current('demo-client',signal),
  holds:await demoServices.withdrawals.accounts('demo-client',signal),partner:await demoServices.partner.read('demo-client',signal)},before)
assert.ok(readCampaignCatalog().events.some(e=>e.action==='terms_version'))
console.log('PASS promotion management lifecycle, permissions, terms, ownership, persistence and financial isolation')
