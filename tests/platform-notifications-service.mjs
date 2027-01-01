import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {createPlatformNotifications,platformNoticeKey,platformNoticeLink,pagePlatformNotices}=await import('../src/dashboard/super-admin/platformNotifications.ts')
const {hasPermission}=await import('../src/dashboard/permissions.ts')
const permissions=['platform:view','notifications:view','notifications:details:view','notifications:manage-read-state',
  'activity:view','clients:view','approvals:view','kyc:view','withdrawals:view']
const session={kind:'demo',role:'SUPER_ADMIN',user:{id:'demo-super_admin'},permissions}
const signal=new AbortController().signal,at='2026-01-01T10:00:00Z'
const event={id:'clients~client-1~event-1',sourceId:'event-1',module:'clients',target:'client-1',action:'status',at,
  href:'https://evil.example',summary:'private secret'}
const request={id:'kyc~kyc-123',kind:'kyc',sourceReference:'kyc-123',submittedAt:at,clientReference:'private'}
const audit={snapshot:async()=>({events:[event,event,{...event,id:'approvals~deposit~event',module:'approvals',target:'deposit~dep-123'}],unavailable:[]})}
const approvals={list:async()=>({items:[request,request],pages:1})}
const make=(s=session,a=audit,p=approvals,storage=()=>window.localStorage)=>createPlatformNotifications(s,a,p,storage,()=>{})
const service=make()
for(const role of ['CLIENT','ADMIN','SALES_AGENT','UNKNOWN']) {
  await assert.rejects(make({...session,role}).snapshot(signal),/access/)
  await assert.rejects(make({...session,role}).update({},signal),/access/)
}
for(const p of ['platform:view','notifications:view']) await assert.rejects(make({...session,permissions:permissions.filter(x=>x!==p)}).snapshot(signal),/access/)
assert.equal(hasPermission(session,'notifications:unknown'),false)
const first=await service.snapshot(signal)
assert.equal(first.items.length,2)
assert.equal(first.items.find(n=>n.category==='clients').sourceEvent,'event-1')
assert.ok(first.items.every(n=>!JSON.stringify(n).includes('private') && !JSON.stringify(n).includes('evil.example')))
assert.ok(first.items.find(n=>n.actionable).href.startsWith('/super-admin/approvals/'))
assert.equal(platformNoticeLink(session,'clients','https://evil.example','status'),null)
assert.equal(platformNoticeLink(session,'approvals','deposit~dep-123','reject'),null)
const unexpected=await make(session,{snapshot:async()=>({events:[{...event,action:'private-sensitive-text'}],unavailable:[]})}).snapshot(signal)
assert.ok(unexpected.items.some(n=>n.title==='Client Management · recorded event'))
assert.ok(!JSON.stringify(unexpected).includes('private-sensitive-text'))
const limited=await make({...session,permissions:permissions.filter(p=>p!=='clients:view')},audit).snapshot(signal)
assert.ok(limited.items.every(n=>n.category!=='clients'))
assert.equal(await service.detail('unknown',signal),null)
assert.equal(pagePlatformNotices(first.items,{category:'verification',read:'unread'}).total,1)
const many=Array.from({length:24},(_,i)=>({...first.items[0],id:'row~'+String(i).padStart(2,'0'),
  at:i<12?'2026-01-01T10:00:00Z':'2026-01-02T10:00:00Z'}))
const second=pagePlatformNotices(many,{from:'2026-01-02',to:'2026-01-02',sort:'oldest',page:2,size:10})
assert.equal(second.total,12)
assert.deepEqual(second.items.map(n=>n.id),['row~22','row~23'])
assert.equal(pagePlatformNotices(many,{search:'no-match',page:99}).total,0)
const id=first.items[0].id,command={action:'read',id,expectedVersion:0,operationId:randomUUID()}
await service.update(command,signal)
await assert.rejects(service.update(command,signal),/already/)
await assert.rejects(service.update({...command,operationId:randomUUID()},signal),/another tab/)
assert.equal((await make().snapshot(signal)).items.filter(n=>n.read).length,1)
await service.update({action:'unread',id,expectedVersion:1,operationId:randomUUID()},signal)
await service.update({action:'all-read',expectedVersion:2,operationId:randomUUID()},signal)
assert.ok((await service.snapshot(signal)).items.every(n=>n.read))
await assert.rejects(service.update({action:'read',id:'foreign',expectedVersion:3,operationId:randomUUID()},signal),/unavailable/)
await assert.rejects(make({...session,permissions:permissions.filter(p=>p!=='notifications:manage-read-state')})
  .update({action:'all-read',expectedVersion:3,operationId:randomUUID()},signal),/access/)
const partial=make(session,{snapshot:async()=>{throw Error('private')}})
assert.deepEqual((await partial.snapshot(signal)).unavailable,['Administrative history'])
await assert.rejects(partial.update({action:'all-read',expectedVersion:3,operationId:randomUUID()},signal),/unavailable/)
const key=platformNoticeKey+'demo-super_admin',raw=records.get(key)
records.set(key,'{broken')
await assert.rejects(service.snapshot(signal),/invalid/)
assert.equal(records.get(key),'{broken')
records.set(key,raw)
const failed=make(session,audit,approvals,()=>({getItem:()=>null,setItem:()=>{throw Error('full')}}))
await assert.rejects(failed.update({action:'all-read',expectedVersion:0,operationId:randomUUID()},signal),/could not save/)
const aborted=new AbortController();aborted.abort()
await assert.rejects(service.snapshot(aborted.signal))
assert.equal([...records.keys()].filter(k=>k.includes('notice-state.v1')).length,0)
// A real shared withdrawal and client inbox state remain untouched by recipient controls.
const {demoServices}=await import('../src/dashboard/demoServices.ts')
const {createClientDirectory}=await import('../src/dashboard/super-admin/clientDirectory.ts')
const {createApprovalCenter}=await import('../src/dashboard/super-admin/approvalCenter.ts')
const financialSession={...session,permissions:[...permissions,'withdrawals:history:view','approvals:review','approvals:history:view']}
records.set('foxnance.demo-kyc.v1.demo-client',JSON.stringify({version:1,ownerId:'demo-client',status:'approved',draft:null,requests:[]}))
const withdrawal=await demoServices.withdrawals.submit('demo-client',
  {accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'10'},randomUUID(),signal)
const directory=createClientDirectory(financialSession,demoServices)
const center=createApprovalCenter(financialSession,demoServices,directory)
const clientKey='foxnance.demo-notice-state.v1.demo-client'
records.set(clientKey,'client-owned-state')
const business=()=>JSON.stringify([...records].filter(([k])=>!k.startsWith(platformNoticeKey)))
const before=business()
const live=createPlatformNotifications(financialSession,{snapshot:async()=>({events:[],unavailable:[]})},center,()=>window.localStorage,()=>{})
const pending=await live.snapshot(signal)
assert.ok(pending.items.some(n=>n.id==='request~withdrawal~'+withdrawal.id))
await live.update({action:'all-read',expectedVersion:3,operationId:randomUUID()},signal)
assert.equal(business(),before)
assert.equal((await center.get('withdrawal~'+withdrawal.id,signal)).reviewStatus,'pending')
assert.equal(records.get(clientKey),'client-owned-state')
console.log('Platform notifications service PASS')
