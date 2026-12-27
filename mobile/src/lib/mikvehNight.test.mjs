// הפסק טהרה ביום חמישי: ליל הטבילה הוא בחמישי שאחריו, מהשקיעה, ולא למחרת.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'
import { plannedMikvehDay } from './cycleCalculator.js'
import { hdOf, mikvehEvening, mikvehEveText, mikvehNight } from './reminderPlan.js'

const JERUSALEM = { lat: 31.7683, lng: 35.2137 }

test('hefsek on Thursday: mikveh the following Thursday evening', () => {
  const hefsek = new Date(2026, 11, 24, 12) // יום חמישי
  assert.equal(hefsek.getDay(), 4)
  const mikveh = plannedMikvehDay(hdOf(hefsek))
  const eve = mikvehEvening(mikveh)
  assert.equal(eve.getDay(), 4)
  assert.equal(eve.getDate(), 31)
  assert.equal(mikvehEveText(mikveh), 'יום חמישי בערב')

  const at = (day, hour) => mikvehNight(mikveh, new Date(2026, 11, day, hour), JERUSALEM)
  assert.deepEqual(at(31, 12), { started: false, passed: false })
  assert.deepEqual(at(31, 20), { started: true, passed: false })
  assert.deepEqual(at(32, 3), { started: true, passed: false }) // לפנות בוקר יום שישי
  assert.deepEqual(at(32, 12), { started: true, passed: true })
})

// הלוח: הסימון על יום חמישי, לא על שישי
test('calendar marks the mikveh on the evening it happens', async (t) => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, logLevel: 'silent' })
  t.after(() => vite.close())
  const { getDayStatus } = await vite.ssrLoadModule('/src/lib/status.js')
  const day = (n) => hdOf(new Date(2026, 11, n, 12))
  const sighting = { _id: 's', hebrewDate: day(13), onah: 'day' }
  const cycle = { _id: 'c', bleedings: [sighting], latestSighting: sighting, phase: 'counting_7', status: 'active',
    hefsekTahara: { hebrewDate: day(17) }, cleanDays: [], mikveDate: {}, createdAt: '2026-12-13T10:00:00Z' }
  const at = (n) => getDayStatus(day(n), [sighting], [cycle], new Map())

  assert.equal(at(24).type, 'mikveh_planned') // חמישי
  assert.equal(at(24).dayNum, 7)
  assert.notEqual(at(25).type, 'mikveh_planned') // שישי
  assert.equal(at(23).type, 'clean')
})
