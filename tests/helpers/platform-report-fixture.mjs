import { randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import { installDemoBrowserStorage } from './demo-browser-storage.mjs'

export async function platformReportFixture() {
  registerHooks({resolve(id,ctx,next){return next(ctx.parentURL?.includes('/src/') && id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
  const original=globalThis.window,records=installDemoBrowserStorage()
  try {
    const {demoServices}=await import('../../src/dashboard/demoServices.ts')
    const {MockFinancialRepository}=await import('../../src/dashboard/mockFinancialRepository.ts')
    const {createMockDeposits}=await import('../../src/dashboard/mockDeposits.ts')
    const {depositOptions}=await import('../../src/dashboard/depositConfig.ts')
    const signal=new AbortController().signal,owner='demo-client'
    records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
    const options={...depositOptions,methods:depositOptions.methods.map(m=>m.id==='bank'?{...m,fees:{providerMinor:0,brokerageMinor:0}}:m)}
    const repo=new MockFinancialRepository(()=>window.localStorage,()=>{},options)
    const deposits=createMockDeposits(repo,id=>id===owner,async(id,s)=>(await demoServices.accounts.list(id,s)).items,demoServices.verification,options)
    const d=await deposits.submit(owner,{accountId:'live-start',methodId:'bank',amount:'125.50'},randomUUID(),signal)
    await repo.transition(owner,{reviewerId:'fixture',transactionId:d.id,status:'completed'},['finance:simulate'])
    return [...records]
  } finally {
    if(original===undefined) delete globalThis.window
    else globalThis.window=original
  }
}
