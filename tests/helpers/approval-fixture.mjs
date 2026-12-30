import { randomUUID } from 'node:crypto'
import { installDemoBrowserStorage } from './demo-browser-storage.mjs'
export async function approvalFixture() {
  const records=installDemoBrowserStorage()
  const {demoServices:s}=await import('../../src/dashboard/demoServices.ts')
  const owner='demo-client',signal=new AbortController().signal
  records.set('foxnance.demo-kyc.v1.'+owner,JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]}))
  for(let n=0;n<12;n++) await s.withdrawals.submit(owner,{accountId:'live-start',methodId:'bank',
    destinationId:'sample-bank-1',amount:'1'},randomUUID(),signal)
  const options=await s.accounts.creation.options(signal),type=options.types[0]
  await s.accounts.creation.submit(owner,{kind:'live',typeId:type.id,platform:'MT5',currency:'USD',
    leverage:type.maxLeverage,virtualBalanceMinor:null},randomUUID(),signal)
  records.delete('foxnance.demo-kyc.v1.'+owner)
  const draft={profileId:'fictional-john',identity:'passport',identitySamples:[{sampleId:'sample-a',category:'passport',side:'single'}],
    address:'utility_bill',addressSample:{sampleId:'sample-b',category:'utility_bill',side:'single'},step:'review'}
  await s.verification.saveDraft(owner,draft,signal)
  await s.verification.submit(owner,draft,randomUUID(),signal)
  return [...records]
}
