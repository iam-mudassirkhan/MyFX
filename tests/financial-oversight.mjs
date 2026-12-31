import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { installDemoBrowserStorage } from './helpers/demo-browser-storage.mjs'
registerHooks({resolve(id,ctx,next){return next(ctx.parentURL?.includes('/src/') && id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const records=installDemoBrowserStorage()
const {demoServices:baseServices}=await import('../src/dashboard/demoServices.ts')
const {MockFinancialRepository}=await import('../src/dashboard/mockFinancialRepository.ts')
const {createMockDeposits}=await import('../src/dashboard/mockDeposits.ts')
const {depositOptions}=await import('../src/dashboard/depositConfig.ts')
const {createMockWithdrawalOperations}=await import('../src/dashboard/mockWithdrawals.ts')
const signal=new AbortController().signal,owner='demo-client'
const kyc=JSON.stringify({version:1,ownerId:owner,status:'approved',draft:null,requests:[]})
records.set('foxnance.demo-kyc.v1.'+owner,kyc)
const options={...depositOptions,methods:depositOptions.methods.map(m=>m.id==='bank'?{...m,fees:{providerMinor:0,brokerageMinor:0}}:m)}
const repo=new MockFinancialRepository(()=>window.localStorage,()=>{},options)
const deposits=createMockDeposits(repo,id=>id===owner,async(id,s)=>(await baseServices.accounts.list(id,s)).items,baseServices.verification,options)
const deposit=await deposits.submit(owner,{accountId:'live-start',methodId:'bank',amount:'125.50'},randomUUID(),signal)
await repo.transition(owner,{reviewerId:'fixture',transactionId:deposit.id,status:'completed'},['finance:simulate'])
const draft={accountId:'live-start',methodId:'bank',destinationId:'sample-bank-1',amount:'100'}
const withdrawal=await baseServices.withdrawals.submit(owner,draft,randomUUID(),signal)
const ops=createMockWithdrawalOperations(repo)
await ops.review.decide({id:'fixture-reviewer',permissions:['finance:review-withdrawal']},owner,withdrawal.id,{status:'approved'})
const executor={id:'fixture-executor',permissions:['finance:execute-payout']}
await ops.payouts.record(executor,owner,withdrawal.id,{status:'processing',attemptId:'fixture'})
await ops.payouts.record(executor,owner,withdrawal.id,{status:'reconciliation_required',attemptId:'fixture'})
await baseServices.transfers.submit(owner,{sourceId:'live-start',destinationId:'live-prime',amount:'20'},randomUUID(),signal)
const fixture=[...records]
delete globalThis.window
const req=createRequire(new URL('../.tools/package.json',import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.tools/browsers')
const {chromium,firefox,webkit}=req('playwright-core'),{AxeBuilder}=req('@axe-core/playwright')
const base=process.argv[2]??'http://127.0.0.1:4260',name=process.argv[3]??'chrome'
const engine=name==='firefox'?firefox:name==='webkit'?webkit:chromium
if(engine!==chromium && !existsSync(engine.executablePath())) {console.log('BLOCKED '+name+' unavailable');process.exit(0)}
const browser=await engine.launch(engine===chromium?{channel:name}:{})
const out='.tools/qa/financial-oversight'
mkdirSync(out,{recursive:true})
const shot=async(p,n)=>{
  if(name!=='chrome') return
  await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await p.screenshot({path:out+'/'+n+'.png',fullPage:true})
}
const button=(p,n)=>p.getByRole('button',{name:n,exact:true})
async function login(p,role) {
  p.setDefaultTimeout(30000)
  await p.goto(base+'/sign-in')
  await p.getByLabel('Email address').fill(role+'@foxnance.com')
  await p.getByLabel('Password',{exact:true}).fill('123456')
  await button(p,'Log in').click()
  await p.waitForURL('**/'+(role==='superadmin'?'super-admin':role)+'/dashboard')
}
const root=base+'/super-admin/financial-oversight'
try {
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  await context.route('https://**/*',r=>r.abort())
  const admin=await context.newPage(),client=await context.newPage()
  await admin.goto(base+'/sign-in')
  await admin.evaluate(entries=>{for(const [k,v] of entries) localStorage.setItem(k,v)},fixture)
  await login(admin,'superadmin');await admin.goto(root)
  await admin.getByRole('heading',{name:'Financial Oversight',exact:true}).waitFor()
  await admin.getByRole('heading',{name:'Completed deposits and withdrawals'}).waitFor()
  await admin.getByText('$125.50 USD',{exact:true}).first().waitFor()
  await shot(admin,'desktop')
  for(const width of [320,360,375,390,412,430,600,768,820,821,822,1024,1280,1366,1440,1536,1920]) {
    await admin.setViewportSize({width,height:900})
    assert.ok(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
    if(width===390) await shot(admin,'mobile')
    if(width===821) await shot(admin,'tablet')
  }
  await admin.setViewportSize({width:1440,height:900})
  if(name==='chrome') {
    const audit=await new AxeBuilder({page:admin}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    assert.deepEqual(audit.violations.map(v=>[v.id,v.nodes[0].target]),[])
  }
  await button(admin,'Reservations').click();await admin.getByRole('heading',{name:'Reservation overview'}).waitFor()
  await shot(admin,'reservations')
  await button(admin,'Reconciliation').click();await admin.getByText('Source requires reconciliation.').waitFor()
  await shot(admin,'reconciliation')
  await button(admin,'Activity').click()
  await admin.getByRole('link',{name:'View transaction '+withdrawal.id}).click()
  await admin.getByRole('heading',{name:withdrawal.id}).waitFor();await shot(admin,'details')
  await admin.goBack();await admin.getByRole('heading',{name:'Financial Oversight',exact:true}).waitFor()
  await button(admin,'Filters').click()
  const dialog=admin.getByRole('dialog')
  await shot(admin,'filters')
  await dialog.getByLabel('Transaction type').selectOption('withdrawal')
  await button(dialog,'Apply filters').click()
  await admin.getByText('1 record found',{exact:true}).waitFor()
  await admin.getByLabel('Search financial activity').fill('missing-reference')
  await admin.getByRole('heading',{name:'No matching financial activity'}).waitFor();await shot(admin,'empty')
  await button(admin,'Clear filters').click()
  await button(admin,'Export CSV').click()
  const downloadPromise=admin.waitForEvent('download')
  await button(admin.getByRole('dialog'),'Download CSV').click()
  const download=await downloadPromise
  assert.ok(readFileSync(await download.path(),'utf8').includes(withdrawal.id))
  await button(admin.getByRole('dialog'),'Done').click()
  await login(client,'client')
  await client.goto(base+'/client/funds/withdraw?accountId=live-start')
  await client.getByLabel('Sample payout destination').selectOption('sample-bank-1')
  await client.getByLabel('Withdrawal amount (USD)').fill('10')
  await button(client,'Continue to Review').click()
  await client.getByLabel(/I understand this is a simulated request/).check()
  await button(client,'Confirm Withdrawal Request').click()
  await client.getByRole('heading',{name:'Pending Review',exact:true}).waitFor()
  await admin.getByText('4 records found',{exact:true}).waitFor()
  const pendingId=client.url().split('/').at(-1),financeKey='foxnance.demo-financial.v1.demo-client'
  const beforeReview=await client.evaluate(k=>localStorage.getItem(k),financeKey)
  const reviewer=await context.newPage();await login(reviewer,'superadmin')
  await reviewer.goto(base+'/super-admin/withdrawals/'+pendingId)
  await reviewer.getByRole('tab',{name:'Administrative Review'}).click()
  await button(reviewer,'Approve for follow-up').click()
  await button(reviewer.getByRole('dialog'),'Confirm decision').click()
  await button(reviewer,'Done').click()
  assert.equal(await client.evaluate(k=>localStorage.getItem(k),financeKey),beforeReview)
  await client.getByRole('heading',{name:'Pending Review',exact:true}).waitFor()
  await reviewer.close()
  await button(client,'Cancel withdrawal').click();await button(client,'Confirm cancellation').click()
  await client.getByRole('heading',{name:'Cancelled',exact:true}).waitFor()
  await admin.getByText('Cancelled',{exact:true}).first().waitFor()
  await client.goto(base+'/client/funds/transfer')
  await client.getByLabel('From · Source account').selectOption('live-start')
  await client.getByLabel('To · Destination account').selectOption('live-prime')
  await client.getByLabel('Amount (USD)').fill('1')
  await button(client,'Continue to Review').click()
  await client.getByLabel(/I understand this transfer/).check()
  await button(client,'Confirm Internal Transfer').click()
  await admin.getByText('5 records found',{exact:true}).waitFor()
  await client.goto(base+'/client/funds/deposit?accountId=live-start')
  await client.getByRole('radio',{name:/Credit \/ debit card/}).check()
  await client.getByLabel('Deposit amount (USD)').fill('5')
  await button(client,'Continue to Review').click()
  await client.getByLabel(/I understand this is a simulated request/).check()
  await button(client,'Confirm Deposit Request').click()
  await client.getByRole('heading',{name:'Pending',exact:true}).waitFor()
  await admin.getByText('6 records found',{exact:true}).waitFor()
  for(const role of ['client','admin','sales']) {
    const denied=await context.newPage();await login(denied,role);await denied.goto(root)
    await denied.getByRole('heading',{name:'Access denied'}).waitFor();await denied.close()
  }
  const key='foxnance.demo-financial.v1.demo-client'
  const raw=await admin.evaluate(k=>localStorage.getItem(k),key)
  await admin.evaluate(k=>localStorage.setItem(k,'{broken'),key);await admin.reload()
  await admin.getByRole('alert').filter({hasText:'This data couldn’t be loaded.'}).waitFor()
  await admin.evaluate(([k,v])=>localStorage.setItem(k,v),[key,raw])
  await button(admin,'Try again').click()
  await admin.getByRole('heading',{name:'Financial Oversight',exact:true}).waitFor()
  await context.close()
  console.log('PASS financial oversight '+name+' responsive, export, ownership and synchronization')
} finally {await browser.close()}
