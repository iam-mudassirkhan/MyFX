import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
const req=createRequire(new URL('../.tools/package.json',import.meta.url))
process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.tools/browsers')
const {chromium,firefox,webkit}=req('playwright-core'),{AxeBuilder}=req('@axe-core/playwright')
const base=process.argv[2]??'http://127.0.0.1:4264',name=process.argv[3]??'chrome'
const engine=name==='firefox'?firefox:name==='webkit'?webkit:chromium
if(engine!==chromium && !existsSync(engine.executablePath())) {console.log('BLOCKED '+name);process.exit(0)}
const browser=await engine.launch(engine===chromium?{channel:name}:{})
const out='.tools/qa/partner-management'
mkdirSync(out,{recursive:true})
const shot=async(p,n)=>{if(name==='chrome'){await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await p.screenshot({path:out+'/'+n+'.png',fullPage:true})}}
const button=(p,n)=>p.getByRole('button',{name:n,exact:true})
async function login(p,role) {
  await p.goto(base+'/sign-in')
  await p.getByLabel('Email address').fill(role+'@foxnance.com')
  await p.getByLabel('Password',{exact:true}).fill('123456')
  await button(p,'Log in').click()
  await p.waitForURL('**/'+(role==='superadmin'?'super-admin':role)+'/dashboard')
}
const root=base+'/super-admin/partners'
try {
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',hasTouch:name==='chrome'})
  await context.route('https://**/*',r=>r.abort())
  const admin=await context.newPage(),client=await context.newPage()
  admin.setDefaultTimeout(30000)
  await login(admin,'superadmin');await admin.goto(root)
  await admin.getByRole('heading',{name:'IB & Partners',exact:true}).waitFor()
  await admin.getByText('FX45678',{exact:true}).waitFor()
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
  await button(admin,'Filters').click()
  const dialog=admin.getByRole('dialog')
  await shot(admin,'filters')
  await admin.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  assert.ok(await button(admin,'Filters').evaluate(e=>document.activeElement===e))
  await admin.setViewportSize({width:390,height:640})
  if(name==='chrome') await button(admin,'Filters').tap()
  else await button(admin,'Filters').click()
  await dialog.getByLabel('From UTC').fill('2025-01-01')
  await dialog.getByRole('button',{name:'Close'}).click()
  assert.ok(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await admin.setViewportSize({width:1440,height:900})
  await button(admin,'Filters').click()
  await dialog.getByLabel('Status').selectOption('Active')
  await button(dialog,'Apply filters').click()
  await admin.getByText('1 partner found').waitFor()
  await admin.getByLabel('Search partners').fill('missing')
  await admin.getByRole('heading',{name:'No matching records'}).waitFor();await shot(admin,'empty')
  await button(admin,'Clear filters').click()
  await admin.getByRole('link',{name:'IB-45678',exact:true}).click()
  await admin.getByRole('heading',{name:'Partner overview'}).waitFor();await shot(admin,'details')
  for(const [tab,heading,file] of [['Referred Clients','Referred Clients','referrals'],['Affiliate Network','Affiliate Network','network'],
    ['Commissions','Commissions','commissions'],['Campaigns','Campaigns','campaigns']]) {
    await button(admin,tab).click();await admin.getByRole('heading',{name:heading,exact:true}).waitFor();await shot(admin,file)
  }
  await login(client,'client');await client.goto(base+'/client/partner/referral-links')
  await client.getByLabel('Campaign name').fill('Review webinar')
  await button(client,'Create demo link').click()
  await client.getByRole('heading',{name:'Review webinar'}).waitFor()
  await admin.getByText('Review webinar',{exact:true}).waitFor()
  const before=await client.evaluate(()=>Object.entries(localStorage).filter(([k])=>/financial|kyc/.test(k)).sort())
  await button(admin,'Overview').click()
  await button(admin,'Flag for review').click()
  await shot(admin,'confirmation')
  await admin.getByRole('dialog').getByLabel('Reason').fill('Review sample attribution')
  await client.goto(base+'/client/partner/referral-links')
  await client.getByLabel('Campaign name').fill('Second webinar')
  await button(client,'Create demo link').click()
  await client.getByRole('heading',{name:'Second webinar'}).waitFor()
  await button(admin.getByRole('dialog'),'Confirm').click()
  await admin.getByRole('alert').filter({hasText:'Partner changed'}).waitFor()
  await button(admin.getByRole('dialog'),'Cancel').click()
  await button(admin,'Flag for review').click()
  await admin.getByRole('dialog').getByLabel('Reason').fill('Review sample attribution')
  await button(admin.getByRole('dialog'),'Confirm').click()
  await admin.getByText('Simulated administrative change saved.').waitFor()
  await button(admin,'Add private note').click()
  await admin.getByRole('dialog').getByLabel('Private note').fill('Private staff observation')
  await button(admin.getByRole('dialog'),'Confirm').click()
  await button(admin,'Administrative History').click()
  await admin.getByText('Private staff observation',{exact:true}).waitFor();await shot(admin,'history')
  assert.deepEqual(await client.evaluate(()=>Object.entries(localStorage).filter(([k])=>/financial|kyc/.test(k)).sort()),before)
  assert.equal(await client.getByText('Private staff observation').count(),0)
  await admin.reload();await button(admin,'Administrative History').click()
  await admin.getByText('Private staff observation',{exact:true}).waitFor()
  await admin.goBack();await admin.getByRole('heading',{name:'IB & Partners',exact:true}).waitFor()
  await admin.goto(root+'/unknown');await admin.getByRole('heading',{name:'Partner unavailable'}).waitFor()
  for(const role of ['client','admin','sales']) {
    const p=await context.newPage();await login(p,role);await p.goto(root)
    await p.getByRole('heading',{name:'Access denied'}).waitFor();await p.close()
  }
  await context.close()
  console.log('PASS partner management '+name+' ownership, responsive, synchronization and private actions')
} finally {await browser.close()}
