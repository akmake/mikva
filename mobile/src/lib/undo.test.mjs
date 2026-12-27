// מחיקת ראייה שנרשמה בטעות מחזירה את הספירה. מריצים את localStore עצמו מול אחסון בזיכרון.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

test('deleting a mistaken sighting restores the clean days', async (t) => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }
  globalThis.window = { localStorage: globalThis.localStorage }
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, ssr: { noExternal: ['@capacitor/preferences', '@capacitor/core'] }, logLevel: 'silent' })
  t.after(() => vite.close())
  const db = await vite.ssrLoadModule('/src/lib/localStore.js')
  const sight = (day) => db.recordSighting({ gregorianDatetime: new Date(2026, 5, day, 12), hebrewDate: { year: 5786, month: 3, day }, onah: 'day' })

  await sight(1)
  await db.recordHefsek({ gregorianDatetime: new Date(2026, 5, 6, 16), hebrewDate: { year: 5786, month: 3, day: 6 } })
  await db.recordBedika({ dayNumber: 1, hebrewDate: { year: 5786, month: 3, day: 7 }, type: 'morning', result: 'clean' })
  const before = await db.getCycle()

  const { sighting } = await db.recordSighting({ gregorianDatetime: new Date(2026, 5, 7, 12), hebrewDate: { year: 5786, month: 3, day: 7 }, onah: 'day' })
  assert.equal((await db.getCycle()).phase, 'waiting_hefsek')
  await db.deleteSighting(sighting._id)
  const after = await db.getCycle()
  assert.equal(after.phase, 'counting_7')
  assert.deepEqual(after.cleanDays, before.cleanDays)
  assert.deepEqual(after.hefsekTahara, before.hefsekTahara)

  await db.recordBedika({ dayNumber: 2, hebrewDate: { year: 5786, month: 3, day: 8 }, type: 'evening', result: 'stain' })
  await db.clearBedika({ dayNumber: 2, type: 'evening' })
  assert.equal((await db.getCycle()).cleanDays.find((d) => d.dayNumber === 2).eveningCheck, 'not_done')
})
