import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    try { return nextResolve(specifier, context) }
    catch (error) {
      if (specifier.startsWith('.') && !specifier.match(/\.\w+$/)) return nextResolve(specifier + '.ts', context)
      throw error
    }
  },
})
try {
  const { creationOptions: options, validateCreation } = await import('../src/dashboard/creationConfig.ts')
  const { MockAccountRepository, createdAccount } = await import('../src/dashboard/mockAccountRepository.ts')
  const { createMockAccountCreation } = await import('../src/dashboard/mockAccountCreation.ts')
  const store = new Map()
  const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
  let notifications = 0
  const repo = new MockAccountRepository(() => storage, () => notifications++)
  const eligibility = { a: 'verification_required', b: 'eligible', c: 'verification_pending', d: 'restricted' }
  const service = createMockAccountCreation(repo, (id) => id in eligibility, (id) => eligibility[id])
  const signal = new AbortController().signal
  const key = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
  const live = { kind: 'live', typeId: 'fox-prime', platform: 'MT5', currency: 'USD', leverage: '1:500', virtualBalanceMinor: null }
  const demo = { ...live, kind: 'demo', virtualBalanceMinor: 1000000, leverage: '1:200' }
  assert.deepEqual(options.types.map((t) => t.minimumLiveDeposit.minor), [1000, 10000, 50000, 200000])
  assert.deepEqual(validateCreation(live, 'eligible', options), {})
  assert.ok(validateCreation({ ...live, platform: 'WebTrader' }, 'eligible', options).platform)
  assert.ok(validateCreation({ ...live, typeId: 'unknown' }, 'eligible', options).typeId)
  assert.ok(validateCreation({ ...live, virtualBalanceMinor: 100 }, 'eligible', options).virtualBalanceMinor)
  assert.ok(validateCreation({ ...demo, virtualBalanceMinor: 123 }, 'eligible', options).virtualBalanceMinor)
  assert.ok(validateCreation({ ...demo, leverage: '1:999' }, 'eligible', options).leverage)
  for (const id of Object.keys(eligibility)) assert.equal(await service.eligibility(id, signal), eligibility[id])
  await assert.rejects(service.submit('d', live, key(1), signal))
  await assert.rejects(service.submit('unknown', live, key(1), signal))
  await assert.rejects(service.submit('a', live, 'invalid', signal))
  const [one, duplicate] = await Promise.all([service.submit('a', { ...live, password: 'never-store' }, key(2), signal), service.submit('a', live, key(2), signal)])
  assert.equal(one.accountId, duplicate.accountId)
  assert.equal(notifications, 1)
  assert.equal(one.request.status, 'pending')
  const pending = createdAccount(one.request)
  assert.equal(pending.balance.minor, 0)
  assert.equal(pending.equity.minor, 0)
  assert.equal(pending.status, 'pending')
  assert.match(pending.reference, /^SIM-L-/)
  assert.ok(!JSON.stringify([...store]).includes('never-store'))
  await assert.rejects(service.submit('a', { ...live, typeId: 'fox-start' }, key(2), signal))
  const simulated = await service.submit('a', demo, key(3), signal)
  const demoAccount = createdAccount(simulated.request)
  assert.equal(demoAccount.balance.minor, 1000000)
  assert.equal(demoAccount.kind, 'demo')
  assert.match(demoAccount.reference, /^SIM-D-/)
  assert.equal(simulated.request.status, 'completed')
  assert.equal(await service.request('b', one.request.id, signal), null)
  assert.deepEqual(repo.accounts('b'), [])
  const restored = new MockAccountRepository(() => storage)
  assert.equal(restored.accounts('a').length, 2)
  assert.equal(restored.request('a', one.request.id).accountId, one.accountId)
  assert.equal(restored.accounts('a').filter((a) => a.kind === 'live').reduce((sum, a) => sum + a.balance.minor, 0), 0)
  const abort = new AbortController(); abort.abort()
  await assert.rejects(service.submit('a', demo, key(4), abort.signal))
  let blocked = true
  let changes = 0
  const faults = new MockAccountRepository(() => ({
    ...storage,
    setItem(name, value) {
      if (blocked) throw new Error('Synthetic write fault')
      storage.setItem(name, value)
    },
  }), () => changes++)
  await assert.rejects(faults.create('a', demo, key(5)), /storage could not save/i)
  assert.equal(faults.accounts('a').length, 2)
  assert.equal(changes, 0)
  blocked = false
  const saved = await faults.create('a', demo, key(5))
  assert.equal((await faults.create('a', demo, key(5))).accountId, saved.accountId)
  assert.equal(restored.accounts('a').length, 3)
  assert.equal(changes, 1)
  const storedKey = [...store.keys()][0]
  store.set(storedKey, '{broken')
  assert.throws(() => restored.accounts('a'))
  console.log('Account creation service: validation, eligibility, idempotency, ownership, balances and storage failure recovery passed')
} finally { /* No external services are used. */ }
