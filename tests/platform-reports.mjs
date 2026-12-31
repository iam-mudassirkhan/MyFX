import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { platformReportFixture } from './helpers/platform-report-fixture.mjs'
const req=createRequire(resolve('.tools/package.json'))
process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.tools/browsers')
const {chromium,firefox,webkit}=req('playwright-core'),{AxeBuilder}=req('@axe-core/playwright')
const base=process.argv[2]??'http://127.0.0.1:5260',name=process.argv[3]??'chrome'
const browser=await (name==='firefox'?firefox:name==='webkit'?webkit:chromium).launch(
  ['chrome','msedge'].includes(name)?{channel:name}:{})
const out='.tools/qa/platform-reports'
mkdirSync(out,{recursive:true})
try {
  const context=await browser.newContext({viewport:{width:1440,height:950},reducedMotion:'reduce',acceptDownloads:true})
  if(name==='chrome') {
    const fixture=await platformReportFixture()
    await context.addInitScript(entries=>{for(const [k,v] of entries) if(localStorage.getItem(k)===null) localStorage.setItem(k,v)},fixture)
  }
  await context.route('https://**/*',r=>r.abort())
  const p=await context.newPage()
  p.setDefaultTimeout(30000)
  const shot=async n=>{if(name==='chrome') await p.screenshot({path:out+'/'+n+'.png'})}
  await p.goto(base+'/sign-in')
  await p.getByLabel('Email address').fill('superadmin@foxnance.com')
  await p.getByLabel('Password',{exact:true}).fill('123456')
  await p.getByRole('button',{name:'Log in',exact:true}).click()
  await p.waitForURL('**/super-admin/dashboard')
  await p.goto(base+'/super-admin/reports')
  await p.getByRole('heading',{name:'Reports & Analytics'}).waitFor()
  await p.locator('.pr-kpi').filter({hasText:'Registered Clients'}).waitFor()
  await shot('desktop')
  if(name==='chrome') {
    await p.getByRole('img',{name:/Completed deposits and withdrawals/}).waitFor()
    await p.getByRole('img',{name:/Completed deposits and withdrawals/}).screenshot({path:out+'/funding-chart.png'})
  }
  if(name==='chrome') {
    const audit=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    assert.deepEqual(audit.violations.map(v=>[v.id,v.nodes[0].target]),[])
  }
  for(const width of [320,360,375,390,412,430,600,768,820,821,822,1024,1280,1366,1440,1536,1920]) {
    await p.setViewportSize({width,height:950})
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
    if(width===390) await shot('mobile')
    if(width===821) await shot('tablet')
  }
  await p.setViewportSize({width:1440,height:950})
  await p.getByLabel('Search reports').fill('Deposit Report')
  await p.getByRole('link',{name:'Generate Report'}).click()
  await p.getByRole('heading',{name:'Configure report'}).waitFor()
  await shot('generator')
  await p.getByLabel('Date preset').selectOption('This Year')
  await p.getByRole('button',{name:'Generate Report'}).click()
  await p.getByRole('heading',{name:'Deposit Report'}).waitFor()
  await shot('preview')
  for(const format of ['CSV','PDF']) {
    const promise=p.waitForEvent('download')
    await p.getByRole('button',{name:'Download '+format}).click()
    const download=await promise,path=out+'/sample.'+format.toLowerCase()
    await download.saveAs(path)
    const bytes=readFileSync(path)
    if(format==='PDF') assert.equal(bytes.subarray(0,5).toString(),'%PDF-')
    else assert.ok(bytes.toString('utf8').includes('Report reference'))
  }
  await p.goBack()
  await p.getByRole('heading',{name:'Configure report'}).waitFor()
  await p.getByRole('link',{name:'Back to reports'}).click()
  await p.getByRole('link',{name:'Report history'}).click()
  await p.getByRole('heading',{name:'Report history'}).waitFor()
  await p.getByRole('link',{name:'Configure fresh report'}).first().waitFor()
  await shot('history')
  await p.reload()
  await p.getByRole('link',{name:'Configure fresh report'}).first().waitFor()
  let second,previous
  if(name==='chrome') {
    second=await context.newPage()
    await second.goto(base+'/sign-in')
    await second.getByLabel('Email address').fill('superadmin@foxnance.com')
    await second.getByLabel('Password',{exact:true}).fill('123456')
    await second.getByRole('button',{name:'Log in',exact:true}).click()
    await second.waitForURL('**/super-admin/dashboard')
    await second.goto(base+'/super-admin/reports/history')
    await second.getByRole('link',{name:'Configure fresh report'}).first().waitFor()
    previous=await second.getByRole('row').count()
  }
  await p.getByRole('link',{name:'Back to reports'}).click()
  await p.getByLabel('Search reports').fill('unavailable report')
  await p.getByText('No reports match your filters.').waitFor()
  await shot('empty')
  await p.getByRole('button',{name:'Clear filters'}).click()
  await shot('library')
  await p.getByLabel('Category').selectOption('Partner')
  assert.equal(await p.getByRole('link',{name:'Generate Report'}).count(),3)
  await p.getByLabel('Category').selectOption('Client')
  await p.getByLabel('Search reports').fill('Client Directory')
  const generate=p.getByRole('link',{name:'Generate Report'})
  await generate.focus();await p.keyboard.press('Enter')
  await p.getByRole('button',{name:'Generate Report'}).click()
  await p.getByRole('heading',{name:'Client Directory Report'}).waitFor()
  if(second) {
    await second.getByRole('row').nth(previous).waitFor()
    await second.close()
  }
  const pdf=p.waitForEvent('download')
  await p.getByRole('button',{name:'Download PDF'}).click()
  await (await pdf).saveAs(out+'/client-directory.pdf')
  assert.equal(readFileSync(out+'/client-directory.pdf').subarray(0,5).toString(),'%PDF-')
  await p.reload()
  await p.getByRole('heading',{name:'Snapshot unavailable'}).waitFor()
  console.log('Platform reports '+name+' PASS')
} finally {await browser.close()}
