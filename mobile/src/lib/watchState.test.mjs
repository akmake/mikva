import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acceptWatchChecks, buildWatchState } from './watchState.js'
import { hdOf, reminderPrefs } from './reminderPlan.js'

const now = new Date(2026, 5, 10, 9)
const day = (offset) => hdOf(new Date(2026, 5, 10 + offset, 12))
const location = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }
const cycle = (extra) => ({
  _id: 'c1', phase: 'counting_7', hefsekTahara: { hebrewDate: day(-2) }, latestSighting: { hebrewDate: day(-7) },
  cleanDays: [{ dayNumber: 2, morningCheck: 'clean', eveningCheck: 'not_done' }], mikveDate: {}, ...extra,
})
const input = (c) => ({ cycle: c, cleanState: {}, vesetConcerns: [], location, now, prefs: reminderPrefs() })

test('state lists the remaining clean days with their windows', () => {
  const state = buildWatchState(input(cycle()))
  assert.equal(state.days.length, 14)
  assert.deepEqual([...new Set(state.checks.map((c) => c.dayNumber))], [2, 3, 4, 5, 6, 7])
  assert.equal(state.checks[0].result, 'clean')
  assert.equal(state.checks[1].result, null)
  assert.ok(state.checks.every((c) => c.start < c.end))
  assert.equal(buildWatchState(input(cycle({ phase: 'waiting_5_days', hefsekTahara: undefined }))).checks.length, 0)
})

test('only a clean result, inside the window, into an empty slot of the same cycle', () => {
  const c = cycle()
  const [morning, evening] = buildWatchState(input(c)).checks
  const inside = { ...evening, at: evening.start + 1000 }
  assert.deepEqual(acceptWatchChecks(c, {}, [inside]), [
    { dayNumber: 2, hebrewDate: evening.hebrewDate, type: 'evening', result: 'clean', cycleId: 'c1' },
  ])
  assert.equal(acceptWatchChecks(c, {}, [{ ...morning, at: morning.start + 1000 }]).length, 0) // כבר רשום
  assert.equal(acceptWatchChecks(c, {}, [{ ...inside, at: evening.end + 1000 }]).length, 0) // אחרי החלון
  assert.equal(acceptWatchChecks(c, {}, [{ ...inside, cycleId: 'old' }]).length, 0)
  assert.equal(acceptWatchChecks(c, {}, [{ ...inside, dayNumber: 3 }]).length, 0)
  assert.equal(acceptWatchChecks(c, { status: 'blocked' }, [inside]).length, 0)
  const stained = cycle({ cleanDays: [{ dayNumber: 2, eveningCheck: 'blood' }] })
  assert.equal(acceptWatchChecks(stained, {}, [inside]).length, 0) // לא דורסים רישום מהטלפון
})
