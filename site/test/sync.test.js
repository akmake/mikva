import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { createApp } from '../server/app.js'
import { createVerifier } from '../server/auth.js'
import { fakeProvider } from '../server/providers/fake.js'
import { fileStore } from '../server/store.js'
// המנוע של האפליקציה, מול השרת האמיתי
import { createSync, emptyShared, merge } from '../../mobile/src/lib/sync/engine.js'

const db = () => ({ seq: 1, sightings: [], cycles: [], observations: [], settings: { useShuar: false, reminders: { phone: true } } })

function device(url, user, id) {
  const me = { data: db(), saved: null }
  const headers = { authorization: `Bearer dev:${user}@example.test`, 'x-device-id': id, 'x-device-kind': 'android', 'content-type': 'application/json' }
  const call = (p, options) => fetch(url + p, { ...options, headers })
  const api = {
    get: async (since, wait) => { const r = await call(`/api/sync?since=${since}${wait ? '&wait=1' : ''}`); assert.equal(r.status, 200); return r.json() },
    put: async (base, blob) => { const r = await call('/api/sync', { method: 'PUT', body: JSON.stringify({ base, blob }) }); if (r.status === 409) return { conflict: true }; assert.equal(r.status, 200); return r.json() },
    remove: () => call('/api/sync', { method: 'DELETE' }),
  }
  me.register = () => call('/api/subscription')
  me.call = call
  me.sync = createSync({
    api,
    local: { read: async () => structuredClone(me.data), write: async (next) => { me.data = structuredClone(next) } },
    state: { load: async () => structuredClone(me.saved), save: async (s) => { me.saved = structuredClone(s) }, clear: async () => { me.saved = null } },
  })
  return me
}
const ids = (d) => d.data.sightings.map((s) => s._id).sort()
const add = (d, id) => { d.data.sightings.push({ _id: id }); d.data.cycles.push({ _id: 'c' + id, bleedings: [id] }) }

test('two devices stay in sync, encrypted', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sync-'))
  const file = path.join(dir, 's.json')
  const config = { production: false, devAuth: true, siteUrl: 'http://site.test', appOrigins: [], firebase: {}, contactEmail: '', syncWaitMs: 1500 }
  const app = createApp({ config, store: fileStore(file), provider: fakeProvider({ siteUrl: config.siteUrl }), verify: createVerifier(config) })
  const server = app.listen(0, 'localhost')
  await new Promise((r) => server.once('listening', r))
  t.after(async () => { server.closeAllConnections(); server.close(); await fs.rm(dir, { recursive: true, force: true }) })
  const url = `http://localhost:${server.address().port}`

  const wife = device(url, 'couple', 'device-wife-1')
  const husband = device(url, 'couple', 'device-husband')
  const third = device(url, 'couple', 'device-third-1')
  const stranger = device(url, 'other', 'device-other-1')
  for (const d of [wife, husband, third, stranger]) await d.register()

  add(wife, 'first-secret-record')
  await wife.sync.start('Secret-pass1')
  const stored = await fs.readFile(file.replace('.json', '.sync.json'), 'utf8')
  assert.ok(!stored.includes('first-secret-record'), 'the server must not see the data')

  await assert.rejects(husband.sync.join('wrong'), { code: 'bad-password' })
  assert.equal(await husband.sync.join('Secret-pass1'), 'ok')
  assert.deepEqual(ids(husband), ['first-secret-record'])

  // זמן אמת: הבעל ממתין, האישה רושמת, והוא מקבל מייד
  const started = Date.now()
  const waiting = husband.sync.once({ wait: true })
  await new Promise((r) => setTimeout(r, 200))
  add(wife, 'second')
  await wife.sync.once()
  assert.equal(await waiting, 'changed')
  assert.ok(Date.now() - started < 1400)
  assert.deepEqual(ids(husband), ['first-secret-record', 'second'])

  // שני הצדדים שינו בלי לראות זה את זה: שום דבר לא הולך לאיבוד
  add(wife, 'from-wife')
  add(husband, 'from-husband')
  husband.data.settings.useShuar = true
  husband.data.settings.reminders = { phone: false }
  await wife.sync.once()
  await husband.sync.once()
  await wife.sync.once()
  assert.deepEqual(ids(wife), ids(husband))
  assert.equal(ids(wife).length, 4)
  assert.equal(wife.data.settings.useShuar, true)
  assert.deepEqual(wife.data.settings.reminders, { phone: true }) // התזכורות לכל מכשיר בנפרד

  // מחיקה עוברת לצד השני, יחד עם הנידה שנשארה ריקה
  wife.data.sightings = wife.data.sightings.filter((s) => s._id !== 'second')
  wife.data.cycles = wife.data.cycles.filter((c) => c._id !== 'csecond')
  await wife.sync.once()
  await husband.sync.once()
  assert.ok(!ids(husband).includes('second'))
  assert.equal(husband.data.cycles.length, 3)

  assert.equal((await third.call('/api/sync?since=0')).status, 403) // מכשיר שלישי
  assert.deepEqual(await (await stranger.call('/api/sync?since=-1')).json(), { version: 0 }) // חשבון אחר

  await wife.sync.stopForBoth()
  assert.equal(await husband.sync.once(), 'gone')
  assert.equal(ids(husband).length, 3) // הנתונים במכשיר נשארים
})

test('merge keeps both sides', () => {
  const rec = (id, v = 1) => ({ _id: id, v })
  const s = (...sightings) => ({ ...emptyShared(), sightings })
  const out = merge(s(rec('a'), rec('b')), s(rec('a', 2), rec('b'), rec('m')), s(rec('a'), rec('t')))
  assert.deepEqual(out.sightings.map((r) => `${r._id}${r.v}`).sort(), ['a2', 'm1', 't1'])
})
