// הפסק טהרה ביום חמישי: ליל הטבילה הוא בחמישי שאחריו, מהשקיעה, ולא למחרת.
import assert from 'node:assert/strict'
import { test } from 'node:test'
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
