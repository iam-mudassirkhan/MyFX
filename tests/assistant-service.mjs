import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({resolve(id,ctx,next){return next(ctx.parentURL?.includes('/src/') && id.startsWith('.') && !/\.\w+$/.test(id)?id+'.ts':id,ctx)}})
const { topics, topicIds, pages } = await import('../src/assistant/knowledge.ts')
const { match } = await import('../src/assistant/match.ts')
const { assistantKey } = await import('../src/assistant/session.ts')
const { createAssistantService, lifetime, validDetails } = await import('../src/assistant/service.ts')
for (const id of topicIds) {
  const t = topics[id]
  assert.equal(match(t.question).id, id, t.question)
  for (const rel of t.related) assert(topics[rel],rel)
  for (const key of t.links) assert(pages[key]?.startsWith('/'),key)
}
for (const [query,id] of Object.entries({
  'How can I open an account?':'open', 'What is the minimum deposit?':'minimum',
  'open a DEMO account':'demo','Which account types are available?':'compare',
  'How do I verify my account?':'kyc','What documents are required?':'documents',
  'How can I withdraw money?':'withdraw','How do I download MT5?':'mt5',
  'Do you support WebTrader?':'web','Can I trade gold?':'metals',
  'Do you offer crypto CFDs?':'crypto','What is your leverage?':'leverage',
  'How can I become an IB partner?':'partner','I forgot my password.':'password',
  'I need help with my deposit.':'depositIssue','minimun depOsit':'minimum',
  'withdrawl':'withdraw','how to make a depsoit':'deposit','practice account':'demo',
  'what is my balance':'private','what should I buy':'advice','gold and crypto':'clarify',
  'account':'accountChoice','will it rain tomorrow':'unknown','investment signals':'advice'
})) assert.equal(match(query).id,id,query)
for (const query of ['Agent','Human support','Talk to a real person','I want to speak to someone','live chat','agnt']) {
  assert.equal(match(query),'agent',query)
}
assert(!validDetails('A','broken'))
assert(validDetails('Test Visitor','test@example.com'))
const data = new Map()
globalThis.sessionStorage = { setItem:(k,v)=>data.set(k,v), getItem:k=>data.get(k), removeItem:k=>data.delete(k) }
const open = () => createAssistantService('guest',true)
let s = open()
const id = s.current().id
s.reply({id:'kyc',question:'private text',at:Date.now()})
const chat = s.requestAgent('kyc','private description')
assert.equal(chat.notification.audience,'SALES_AGENT')
assert.equal(chat.notification.permission,'live-support:accept')
assert.equal(chat.notification.conversationId,id)
assert(!data.get(assistantKey).includes('private'))
assert.equal(s.requestAgent('funds','').request.id,chat.request.id)
assert.deepEqual(open().requestAgent('funds','').notification,chat.notification)
assert.equal(s.cancel().notification,undefined)
assert(!open().current().request)
assert.notEqual(s.reset().id,id)
assert(!createAssistantService('guest',false).requestAgent('funds','').request)
s.requestAgent('general','')
assert(!createAssistantService('client',true).current().request)
s = open()
s.requestAgent('general','')
data.set(assistantKey,JSON.stringify({...JSON.parse(data.get(assistantKey)),started:Date.now()-lifetime}))
assert(!open().current().request)
for (const raw of ['{', 'null', '{"turns":{}}']) {
  data.set(assistantKey,raw)
  assert.equal(open().current().turns.length,0)
}
globalThis.sessionStorage = null
assert(open().requestAgent('kyc','').notification)
console.log(topicIds.length,'topics, matching, isolation, handoff and persistence passed')
