import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildWatchState, sightingTime, watchAction } from './watchState.js'
import { hdOf, reminderPrefs } from './reminderPlan.js'

const now = new Date(2026, 5, 10, 9)
const day = (offset) => hdOf(new Date(2026, 5, 10 + offset, 12))
const location = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }
const cycle = (extra) => ({
  _id: 'c1', phase: 'counting_7', hefsekTahara: { hebrewDate: day(-2) }, latestSighting: { hebrewDate: day(-7) },
  cleanDays: [{ dayNumber: 2, morningCheck: 'clean', eveningCheck: 'not_done' }], mikveDate: {}, ...extra,
})
const input = (c) => ({ cycle: c, cleanState: {}, vesetConcerns: [], location, now, prefs: reminderPrefs() })
const at = (h, m = 0, d = 10) => +new Date(2026, 5, d, h, m)

test('state lists the remaining clean days, windows and ring', () => {
  const state = buildWatchState(input(cycle()))
  assert.equal(state.days.length, 14)
  assert.deepEqual(state.days[0].ring, { done: 2, total: 7 })
  assert.deepEqual(state.loc, { lat: location.lat, lng: location.lng })
  assert.deepEqual([...new Set(state.checks.map((c) => c.dayNumber))], [2, 3, 4, 5, 6, 7])
  const waiting = buildWatchState(input(cycle({ phase: 'waiting_5_days', hefsekTahara: undefined, latestSighting: { hebrewDate: day(-1) } })))
  assert.equal(waiting.checks.length, 0)
  assert.deepEqual(waiting.days[0].ring, { done: 2, total: 5 })
})

test('dashboard facts follow the phase, and are hidden in discreet mode', () => {
  const labels = (c, prefs) => buildWatchState({ ...input(c), prefs: reminderPrefs(prefs) }).days[0].facts.map((f) => f[0])
  assert.deepEqual(labels(cycle()), ['עד הטבילה', 'בדיקת בוקר', 'בדיקת ערב', 'ליל הטבילה', 'זריחה', 'שקיעה'])
  const waiting = cycle({ phase: 'waiting_5_days', hefsekTahara: undefined, latestSighting: { hebrewDate: day(-1) } })
  assert.equal(labels(waiting)[0], 'עד הפסק טהרה')
  assert.ok(labels(null).includes('שקיעה'))
  assert.deepEqual(labels(cycle(), { discreet: true }), [])
})

test('checks: clean or blood, from the window start to the end of that day, never softening a record', () => {
  const c = cycle()
  const [morning, evening] = buildWatchState(input(c)).checks
  const act = (event, state = {}, cy = c) => watchAction(cy, state, [], event)
  const clean = { ...evening, result: 'clean', at: evening.start + 1000 }
  assert.deepEqual(act(clean), { bedika: { dayNumber: 2, hebrewDate: evening.hebrewDate, type: 'evening', result: 'clean', cycleId: 'c1' } })
  assert.ok(act({ ...clean, at: evening.end + 60_000 })) // נרשם אחרי החלון, באותו יום
  assert.equal(act({ ...clean, at: evening.start - 1000 }), null)
  assert.equal(act({ ...clean, at: at(9, 0, 11) }), null)
  assert.equal(act({ ...clean, result: 'whatever' }), null)
  assert.equal(act({ ...clean, cycleId: 'old' }), null)
  assert.equal(act(clean, { status: 'blocked' }), null)
  // הבוקר כבר "נקייה": דם מחליף, נקייה לא
  assert.equal(act({ ...morning, result: 'clean', at: morning.start + 1000 }), null)
  assert.equal(act({ ...morning, result: 'stain', at: morning.start + 1000 }).bedika.result, 'stain')
  const stained = cycle({ cleanDays: [{ dayNumber: 2, eveningCheck: 'stain' }] })
  assert.equal(act(clean, {}, stained), null)
})

test('sighting: hebrew date and onah follow sunrise and sunset', () => {
  const loc = { lat: location.lat, lng: location.lng }
  assert.deepEqual(sightingTime(at(3), loc), { hebrewDate: day(0), onah: 'night' })
  assert.deepEqual(sightingTime(at(12), loc), { hebrewDate: day(0), onah: 'day' })
  assert.deepEqual(sightingTime(at(22), loc), { hebrewDate: day(1), onah: 'night' })
})

test('sighting: one per day, known types only, not from the future', () => {
  const event = { type: 'sighting', sourceType: 'kesem', at: at(12), loc: { lat: location.lat, lng: location.lng } }
  const act = (e, sightings = []) => watchAction(null, {}, sightings, e, at(13))
  const { sighting } = act(event)
  assert.equal(sighting.sourceType, 'kesem')
  assert.equal(sighting.onah, 'day')
  assert.deepEqual(sighting.hebrewDate, day(0))
  assert.equal(act(event, [{ hebrewDate: day(0) }]), null)
  assert.equal(act({ ...event, sourceType: 'leida' }), null)
  assert.equal(act({ ...event, at: at(15) }), null)
  assert.equal(act({ ...event, loc: undefined }), null)
})
