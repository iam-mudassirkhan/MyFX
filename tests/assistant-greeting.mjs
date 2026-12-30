import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'

const { chromium } = createRequire(new URL('../.tools/package.json',import.meta.url))('playwright-core')
const [base='http://127.0.0.1:4262',channel='chrome'] = process.argv.slice(2)
const browser = await chromium.launch({channel})
const out = '.tools/qa/assistant/' + channel + '-greeting'
mkdirSync(out,{recursive:true})
try {
  const p = await browser.newPage({viewport:{width:1440,height:900},hasTouch:true})
  const errors = []
  p.on('pageerror',error => errors.push(error.message))
  await p.route('https://**/*',route=>route.abort())
  const hello = p.getByRole('button',{name:/Hi, I’m your Foxnance Assistant/})
  const bubble = p.locator('.fa-greeting')
  const launch = p.locator('.fa-launch')
  async function visible() {
    await hello.waitFor({timeout:9000})
    await p.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.fa-greeting')).opacity)===1)
  }
  async function hidden() {
    await bubble.waitFor({state:'hidden',timeout:9000})
    assert.equal(await p.locator('dialog[open]').count(),0)
  }
  await p.goto(base+'/')
  await visible()
  assert.equal(await p.locator('dialog[open]').count(),0)
  const icon = await launch.locator('.fa-fox').evaluate(e=>getComputedStyle(e).backgroundImage)
  assert.match(icon,/fox-support.*webp/)
  await p.screenshot({path:out+'/desktop.png'})
  await hidden()
  await visible()
  await p.getByRole('button',{name:'Dismiss greeting'}).click()
  await hidden()
  assert(await launch.evaluate(button=>button===document.activeElement))
  // An older build may already have marked this session as seen.
  await p.evaluate(()=>sessionStorage.setItem('foxnance.assistant.greeting.v1','seen'))
  await p.reload()
  await visible()
  await p.reload()
  await launch.waitFor()
  await p.evaluate(()=>window.scrollTo({top:120,behavior:'instant'}))
  await visible()
  await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.reload()
  await visible()
  assert.equal(await bubble.evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
  for (const width of [320,360,390,768]) {
    await p.setViewportSize({width,height:width===320?568:844})
    await p.waitForTimeout(120)
    const bounds=await bubble.boundingBox()
    const iconBounds=await launch.boundingBox()
    assert(bounds.x>=0 && bounds.x+bounds.width<iconBounds.x && bounds.y+bounds.height<=p.viewportSize().height)
    const covered = await bubble.evaluate(el => {
      const b = el.getBoundingClientRect()
      return [...document.querySelectorAll('.fx :is(a,button,input,textarea,select)')].filter(target => {
        const r = target.getBoundingClientRect()
        return r.width && r.height && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top
      }).map(target => target.textContent.trim().slice(0,40))
    })
    assert.deepEqual(covered,[], 'Controls under greeting at ' + width + ': ' + covered.join(', '))
    await p.screenshot({path:out+'/'+width+'.png'})
  }
  await hello.tap()
  await p.getByRole('dialog',{name:'Foxnance Assistant'}).waitFor()
  assert(!await bubble.count())
  await p.keyboard.press('Escape')
  await p.reload()
  await visible()
  await p.keyboard.press('Escape')
  await hidden()
  assert.deepEqual(errors,[])
  console.log(channel,'greeting, timed exit, return, dismissal, focus, reload, reduced motion, touch and Escape passed')
} finally { await browser.close() }
