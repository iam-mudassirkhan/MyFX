import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return next(specifier + '.ts', context)
    throw error
  }
} })
const { MockFinancialRepository } = await import('../src/dashboard/mockFinancialRepository.ts')
const { createMockTransfers } = await import('../src/dashboard/mockTransfers.ts')
const { createMockWithdrawals } = await import('../src/dashboard/mockWithdrawals.ts')
const { createMockDeposits } = await import('../src/dashboard/mockDeposits.ts')
const { createMockHistory } = await import('../src/dashboard/mockHistory.ts')
const owner = 'fixture', signal = new AbortController().signal
const key = n => '00000000-0000-4000-8000-' + String(n).padStart(12,'0')
const usd = minor => ({ minor, currency: 'USD' })
const a = { id:'a', reference:'A', name:'Start', kind:'live', platform:'MT5', status:'active', balance:usd(350000), equity:usd(350000), usedMargin:usd(0), leverage:'1:500' }
const accounts = [a, { ...a, id:'b', reference:'B' }]
const kyc = { state:'eligible', verificationStatus:'approved' }
const map = new Map()
const storage = () => ({ getItem:k=>map.get(k)??null, setItem:(k,v)=>map.set(k,v) })
const repo = new MockFinancialRepository(storage)
const authorized = id => id === owner
const transfers = createMockTransfers(repo, authorized, ()=>accounts, ()=>kyc, ()=>'clear')
const withdrawals = createMockWithdrawals(repo, authorized, ()=>accounts, ()=>kyc, ()=>'clear')
const deposits = createMockDeposits(repo, authorized, async()=>accounts, { eligibility:async()=>kyc })
const legacy = [{ id:'old-1', accountId:'a', type:'deposit', amount:usd(10000), at:'2025-01-01T00:00:00Z', status:'completed' }]
const history = createMockHistory(repo, authorized, ()=>accounts, legacy)
const dep = await deposits.submit(owner, { accountId:'a', methodId:'bank', amount:'20' }, key(1), signal)
const wd = await withdrawals.submit(owner, { accountId:'a', methodId:'bank', destinationId:'sample-bank-1', amount:'1000' }, key(2), signal)
for(let n=3;n<16;n++) await transfers.submit(owner,{ sourceId:'a', destinationId:'b', amount:'1' },key(n),signal)
const page = await history.list(owner,{limit:5},signal)
assert.equal(page.total,16)
assert.equal(page.items.length,5)
assert.equal(page.nextCursor,'5')
assert.equal(page.summary.deposits,10000)
assert.equal(page.summary.withdrawals,0)
assert.equal(page.summary.transfers,1300)
assert.equal(page.summary.pending,2)
const all = await history.list(owner,{type:'transfer',accountId:'b',limit:100},signal)
assert.equal(all.total,13)
assert.equal(new Set(all.items.map(t=>t.id)).size,13)
assert.equal(all.items[0].destinationReference,'B')
assert.equal((await history.list(owner,{search:'bank',status:'pending'},signal)).items[0].id,dep.id)
assert.equal((await history.list(owner,{search:'A',type:'withdrawal'},signal)).items[0].id,wd.id)
assert.equal((await history.list(owner,{from:'2024-01-01',to:'2025-12-31'},signal)).total,1)
assert.equal((await history.list(owner,{sort:'oldest',limit:1},signal)).items[0].id,'old-1')
assert.equal((await history.list(owner,{sort:'amount',limit:1},signal)).items[0].id,wd.id)
assert.equal(await history.detail(owner,'missing',signal),null)
await assert.rejects(history.detail('other',dep.id,signal))
await assert.rejects(history.list(owner,{accountId:'foreign'},signal))
await assert.rejects(history.list(owner,{from:'2025-02-30'},signal))
await assert.rejects(history.list(owner,{cursor:'bad'},signal))
await withdrawals.cancel(owner,wd.id,signal)
assert.equal((await history.detail(owner,wd.id,signal)).status,'cancelled')
assert.equal((await history.list(owner,{},signal)).summary.pending,1)
const reloaded = createMockHistory(new MockFinancialRepository(storage),authorized,()=>accounts,legacy)
assert.equal((await reloaded.list(owner,{},signal)).total,16)
assert.equal(repo.applyBalances(owner,accounts)[0].balance.minor,348700)
console.log('Unified history filters, pagination, totals, isolation, cancellation and persistence passed')
