import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const req=createRequire(resolve('.tools/package.json'))
process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.tools/browsers')
const {chromium,firefox,webkit}=req('playwright-core'),{AxeBuilder}=req('@axe-core/playwright')
const base=process.argv[2]??'http://127.0.0.1:4288',engine=process.argv[3]??'chrome'
const browser=await (engine==='firefox'?firefox:engine==='webkit'?webkit:chromium).launch(
  ['chrome','msedge'].includes(engine)?{channel:engine}:{})
const out='.tools/qa/activity-audit'
mkdirSync(out,{recursive:true})
try {
  const context=await browser.newContext({viewport:{width:1440,height:950},reducedMotion:'reduce',acceptDownloads:true})
  await context.route('https://**/*',r=>r.abort())
  const page=await context.newPage(),other=await context.newPage()
  page.setDefaultTimeout(30000);other.setDefaultTimeout(30000)
  const button=(p,name)=>p.getByRole('button',{name,exact:true})
  const shot=async name=>{if(engine==='chrome') await page.screenshot({path:out+'/'+name+'.png',fullPage:true})}
  async function login(p) {
    await p.goto(base+'/sign-in')
    await p.getByLabel('Email address').fill('superadmin@foxnance.com')
    await p.getByLabel('Password',{exact:true}).fill('123456')
    await button(p,'Log in').click();await p.waitForURL('**/super-admin/dashboard')
  }
  await login(page);await login(other)
  await page.goto(base+'/super-admin/activity')
  await page.getByRole('heading',{name:'Activity Logs',exact:true}).waitFor()
  await page.getByText('No recorded events match these filters.').waitFor()
  await shot('empty')
  await other.goto(base+'/super-admin/settings/general')
  await other.getByLabel('Default client directory rows').selectOption('25')
  await button(other,'Review and save').click()
  await other.getByRole('dialog').getByLabel('Reason').fill('Verify audit cross-tab update')
  await button(other.getByRole('dialog'),'Confirm changes').click()
  await page.getByRole('link',{name:'View details',exact:true}).first().waitFor()
  await shot('desktop')
  if(engine==='chrome') {
    const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    assert.deepEqual(audit.violations.map(v=>[v.id,v.nodes[0].target]),[])
  }
  for(const width of [320,360,375,390,412,430,600,768,820,821,822,1024,1280,1366,1440,1536,1920]) {
    await page.setViewportSize({width,height:900})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
    if(width===390) await shot('mobile')
    if(width===820) await shot('tablet')
  }
  await page.setViewportSize({width:390,height:844})
  const filters=button(page,'Filter options')
  await filters.focus()
  await page.keyboard.press('Enter')
  assert.equal(await filters.getAttribute('aria-expanded'),'true')
  await page.getByLabel('Module',{exact:true}).selectOption('settings')
  await page.keyboard.press('Tab')
  await filters.focus()
  await page.keyboard.press('Space')
  assert.equal(await filters.getAttribute('aria-expanded'),'false')
  await button(page,'Clear filters').click()
  await page.setViewportSize({width:1440,height:950})
  await page.getByLabel('Search activity').fill('nonexistent')
  await page.getByText('No recorded events match these filters.').waitFor()
  await button(page,'Clear filters').click()
  await page.getByLabel('Module',{exact:true}).selectOption('settings')
  await page.getByRole('link',{name:'View details',exact:true}).first().waitFor()
  const downloadPromise=page.waitForEvent('download')
  await button(page,'Export CSV').click()
  const download=await downloadPromise
  assert.equal(download.suggestedFilename(),'foxnance-activity-demo.csv')
  const csv=readFileSync(await download.path(),'utf8')
  assert.ok(csv.includes('System Settings') && !csv.includes('Verify audit cross-tab update'))
  await page.getByRole('link',{name:'View details',exact:true}).first().click()
  await page.getByRole('heading',{name:'Activity event details'}).waitFor()
  await shot('detail')
  await page.reload()
  await page.getByRole('heading',{name:'Activity event details'}).waitFor()
  await page.goBack()
  await page.getByRole('heading',{name:'Activity Logs',exact:true}).waitFor()
  assert.equal(await page.getByLabel('Module',{exact:true}).inputValue(),'settings')
  await page.goto(base+'/super-admin/activity/unknown')
  await page.getByRole('heading',{name:'Event unavailable'}).waitFor()
  await page.keyboard.press('Tab')
  console.log('Activity audit workflow PASS '+engine)
  await context.close()
} finally {await browser.close()}
