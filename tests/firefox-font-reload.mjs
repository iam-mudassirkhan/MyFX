import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.tools/browsers')
const {firefox}=createRequire(resolve('.tools/package.json'))('playwright-core')
const base=process.argv[2]??'http://127.0.0.1:4277'
const browser=await firefox.launch()
try {
  const page=await browser.newPage(),errors=[]
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  const ready=async()=>page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('16px Inter')})
  await page.goto(base+'/platforms/metatrader-5',{waitUntil:'domcontentloaded'})
  const coldFont=await ready(),cold=errors.splice(0)
  await page.reload({waitUntil:'domcontentloaded'})
  const warmFont=await ready(),warm=errors.splice(0)
  // Reproduce the original test's immediate reload without waiting for fonts.
  await page.goto(base+'/platforms/metatrader-5',{waitUntil:'domcontentloaded'})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  console.log(JSON.stringify({cold:{fontReady:coldFont,errors:cold},warm:{fontReady:warmFont,errors:warm},
    immediateReload:{errors}},null,2))
  assert.equal(coldFont,true);assert.equal(warmFont,true)
  assert.deepEqual(cold,[]);assert.deepEqual(warm,[])
} finally {await browser.close()}
