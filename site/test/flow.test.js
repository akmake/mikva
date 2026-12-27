import { test } from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs/promises'
import { createApp } from '../server/app.js'
import { createVerifier } from '../server/auth.js'
import { fakeProvider } from '../server/providers/fake.js'
import { fileStore } from '../server/store.js'
import { parseCoupons, productionProblems } from '../server/config.js'
import { PLANS } from '../server/plans.js'
import { parseCustomer } from '../server/customer.js'
import { addMonths, applyEvent, emptyRecord, addOrder, statusOf } from '../server/subscriptions.js'

const NOW = Date.parse('2027-01-10T12:00:00Z')
const base = () => addOrder(emptyRecord('u', 'a@example.test'), { id: 'o1', plan: 'monthly' })
const paid = (extra) => ({ id: 'e1', type: 'paid', orderId: 'o1', subscriptionRef: 's1', amount: PLANS.monthly.price, currency: 'ILS', ...extra })

test('calendar months', () => {
  assert.equal(addMonths('2027-01-31T00:00:00Z', 1).toISOString(), '2027-02-28T00:00:00.000Z')
  assert.equal(addMonths('2028-02-29T00:00:00Z', 12).toISOString(), '2029-02-28T00:00:00.000Z')
})

test('payment, duplicate, renewal, cancel, refund', () => {
  let r = applyEvent(base(), paid(), NOW).record
  assert.equal(r.paidUntil, '2027-02-10T12:00:00.000Z')
  assert.equal(applyEvent(r, paid(), NOW).result, 'duplicate')
  r = applyEvent(r, paid({ id: 'e2', orderId: undefined }), NOW).record // חידוש לפי הוראת הקבע
  assert.equal(r.paidUntil, '2027-03-10T12:00:00.000Z')
  r = applyEvent(r, { id: 'e3', type: 'canceled', orderId: 'o1', subscriptionRef: 's1' }, NOW).record
  assert.equal(statusOf(r, NOW).active, true)
  assert.equal(r.renews, false)
  r = applyEvent(r, { id: 'e4', type: 'refunded', orderId: 'o1' }, NOW).record
  assert.equal(statusOf(r, NOW + 1).active, false)
})

test('wrong amount or unknown order is rejected', () => {
  assert.equal(applyEvent(base(), paid({ amount: 1 }), NOW).result, 'rejected')
  assert.equal(applyEvent(base(), paid({ orderId: 'zzz', subscriptionRef: 'zzz' }), NOW).result, 'rejected')
})

test('a second standing order cancels the first', () => {
  const first = applyEvent(addOrder(base(), { id: 'o2', plan: 'annual' }), paid(), NOW).record
  const out = applyEvent(first, paid({ id: 'e9', orderId: 'o2', subscriptionRef: 's2', amount: PLANS.annual.price }), NOW)
  assert.equal(out.cancelRef, 's1')
})

test('production refuses fake payments and missing settings', () => {
  const c = { production: true, firebase: { apiKey: '' }, mongoUri: '', siteUrl: 'http://x', provider: 'fake' }
  assert.equal(productionProblems(c).length, 4)
})

test('full name and phone', () => {
  assert.deepEqual(parseCustomer({ fullName: ' רחל  כהן ', phone: '+972-52-123 4567' }), { fullName: 'רחל כהן', phone: '0521234567' })
  assert.ok(parseCustomer({ fullName: 'רחל', phone: '0521234567' }).error)
  assert.ok(parseCustomer({ fullName: 'רחל <b>', phone: '0521234567' }).error)
  assert.ok(parseCustomer({ fullName: 'רחל כהן', phone: '031234567' }).error)
})

test('http flow', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sub-'))
  const config = { production: false, devAuth: true, siteUrl: 'http://site.test', appOrigins: ['https://localhost'], firebase: {}, contactEmail: '' }
  const provider = fakeProvider({ siteUrl: config.siteUrl })
  const app = createApp({ config, store: fileStore(path.join(dir, 's.json')), provider, verify: createVerifier(config) })
  const server = app.listen(0, 'localhost')
  await new Promise((r) => server.once('listening', r))
  t.after(async () => { server.close(); await fs.rm(dir, { recursive: true, force: true }) })
  const { port } = server.address()
  const call = (url, { token = 'dev:a@example.test', ...o } = {}) => fetch(`http://localhost:${port}${url}`, {
    redirect: 'manual', ...o, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...o.headers },
  })
  const json = { 'content-type': 'application/json' }
  const checkout = (body) => call('/api/checkout', { method: 'POST', headers: json, body: JSON.stringify(body) })

  assert.equal((await call('/api/subscription', { token: null })).status, 401)
  assert.equal((await (await call('/api/subscription')).json()).active, false)
  assert.equal((await checkout({ plan: 'toString' })).status, 400)
  assert.equal((await checkout({ plan: 'annual' })).status, 400) // בלי שם וטלפון
  const who = { fullName: 'רחל כהן', phone: '052-1234567' }
  const { url } = await (await checkout({ plan: 'annual', price: 1, ...who })).json()
  const order = new URL(url).searchParams.get('order')

  // אירוע לא חתום לא מפעיל מנוי
  const forged = await call('/api/webhooks/fake', { method: 'POST', token: null, headers: { 'x-signature': 'x' }, body: JSON.stringify(paid({ orderId: order, amount: PLANS.annual.price })) })
  assert.equal(forged.status, 400)
  assert.equal((await (await call('/api/subscription')).json()).active, false)

  await call('/api/fake/pay', { method: 'POST', token: null, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `order=${order}&outcome=paid` })
  const after = await (await call('/api/subscription')).json()
  assert.equal(after.active, true)
  assert.equal(after.plan, 'annual')
  assert.equal(after.manageUrl, 'http://site.test/account')
  assert.equal((await checkout({ plan: 'monthly', ...who })).status, 409)

  const other = await (await call('/api/subscription', { token: 'dev:b@example.test' })).json()
  assert.equal(other.active, false)

  const canceled = await (await call('/api/cancel', { method: 'POST' })).json()
  assert.equal(canceled.active, true)
  assert.equal(canceled.renews, false)
  assert.ok(provider.canceled.has(`sub-${order}`))

  const preflight = await call('/api/subscription', { method: 'OPTIONS', token: null, headers: { origin: 'https://localhost', 'access-control-request-method': 'GET' } })
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://localhost')

  assert.equal((await call('/api/subscription', { method: 'DELETE' })).status, 204)
  assert.equal((await (await call('/api/subscription')).json()).active, false)
})

test('two devices per account', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dev-'))
  const config = { production: false, devAuth: true, siteUrl: 'http://site.test', appOrigins: ['https://localhost'], firebase: {}, contactEmail: '' }
  const app = createApp({ config, store: fileStore(path.join(dir, 's.json')), provider: fakeProvider({ siteUrl: config.siteUrl }), verify: createVerifier(config) })
  const server = app.listen(0, 'localhost')
  await new Promise((r) => server.once('listening', r))
  t.after(async () => { server.close(); await fs.rm(dir, { recursive: true, force: true }) })
  const url = `http://localhost:${server.address().port}/api/subscription`
  const headers = (id) => ({ authorization: 'Bearer dev:c@example.test', ...(id && { 'x-device-id': id, 'x-device-kind': 'android' }) })
  const check = async (id) => (await fetch(url, { headers: headers(id) })).json()
  const drop = (id, as) => fetch(`${url}/devices/${id}`, { method: 'DELETE', headers: headers(as) })

  // הסרה כשאין עדיין רשומה לא יוצרת אחת
  assert.equal((await drop('device-one', 'device-one')).status, 204)
  assert.equal((await check()).devices.length, 0)

  assert.equal((await check('device-one')).deviceAllowed, true)
  assert.equal((await check('device-two')).deviceAllowed, true)
  assert.equal((await check('device-one')).deviceAllowed, true)
  const third = await check('device-three')
  assert.equal(third.deviceAllowed, false)
  assert.deepEqual(third.devices.map((d) => d.id), ['device-one', 'device-two'])
  assert.equal((await check()).devices.length, 2) // האתר עצמו לא תופס מקום

  await drop('device-one', 'device-three')
  assert.equal((await check('device-three')).deviceAllowed, true)
  assert.equal((await check('device-one')).deviceAllowed, false)
})

test('coupon: one free month, once, with a use limit', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cpn-'))
  const config = { production: false, devAuth: true, siteUrl: 'http://site.test', appOrigins: [], firebase: {}, contactEmail: '', coupons: parseCoupons('kalla:2, bad, x:0') }
  assert.deepEqual([...config.coupons], [['KALLA', 2]])
  const app = createApp({ config, store: fileStore(path.join(dir, 's.json')), provider: fakeProvider({ siteUrl: config.siteUrl }), verify: createVerifier(config) })
  const server = app.listen(0, 'localhost')
  await new Promise((r) => server.once('listening', r))
  t.after(async () => { server.close(); await fs.rm(dir, { recursive: true, force: true }) })
  const url = `http://localhost:${server.address().port}`
  const redeem = (who, code) => fetch(url + '/api/coupon', { method: 'POST', headers: { authorization: `Bearer dev:${who}@example.test`, 'content-type': 'application/json' }, body: JSON.stringify({ code }) })

  assert.equal((await redeem('a', 'nope')).status, 400)
  const ok = await (await redeem('a', ' kalla ')).json()
  assert.equal(ok.active, true)
  assert.equal(ok.renews, false)
  assert.equal((await redeem('a', 'KALLA')).status, 409)
  const two = await Promise.all(['b', 'c'].map((who) => redeem(who, 'KALLA')))
  assert.deepEqual(two.map((r) => r.status).sort(), [200, 409]) // נשאר מקום לאחת
})
