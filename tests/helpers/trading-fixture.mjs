import { randomUUID } from 'node:crypto'
import { installDemoBrowserStorage } from './demo-browser-storage.mjs'
export async function tradingFixture() {
  const records=installDemoBrowserStorage()
  const {demoServices:s}=await import('../../src/dashboard/demoServices.ts')
  const owner='demo-client',signal=new AbortController().signal
  records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
  const options=await s.accounts.creation.options(signal),type=options.types[0]
  const live=await s.accounts.creation.submit(owner,{kind:'live',typeId:type.id,platform:'MT5',currency:'USD',
    leverage:type.maxLeverage,virtualBalanceMinor:null},randomUUID(),signal)
  const demo=await s.accounts.creation.submit(owner,{kind:'demo',typeId:type.id,platform:'MT5',currency:'USD',
    leverage:type.maxLeverage,virtualBalanceMinor:options.demoBalances[0].minor},randomUUID(),signal)
  await s.withdrawals.submit(owner,{accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'},randomUUID(),signal)
  await s.transfers.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'50'},randomUUID(),signal)
  return {entries:[...records],liveId:live.accountId,demoId:demo.accountId}
}
