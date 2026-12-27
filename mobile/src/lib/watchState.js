// ── מה השעון מקבל, ומה מקבלים ממנו ─────────────────────────────────────────
// פונקציות טהורות. אין כאן הלכה חדשה: המצב מגיע מלוח הווידג׳ט, והחלונות מאותה
// פונקציה שמסך הבית משתמש בה.
import { bedikaWindows } from './cycleCalculator.js'
import { daysBetween } from './hebrewCalendar.js'
import { buildWidgetSnapshot, hdOf } from './reminderPlan.js'

const SLOTS = {
  morning: { field: 'morningCheck', start: 'morningStart', end: 'morningEnd' },
  evening: { field: 'eveningCheck', start: 'eveningStart', end: 'eveningEnd' },
}

const counting = (cycle, cleanState) => Boolean(
  cycle?.phase === 'counting_7' && cycle.hefsekTahara?.hebrewDate && !cycle.mikveDate?.actual && cleanState?.status !== 'blocked',
)
const savedResult = (cycle, n, field) => {
  const value = (cycle.cleanDays ?? []).find((d) => d.dayNumber === n)?.[field]
  return !value || value === 'not_done' ? null : value === 'clean' ? 'clean' : 'other'
}

export function buildWatchState(input) {
  const { cycle, cleanState, location, now } = input
  const { lang, discreet, days } = buildWidgetSnapshot(input)
  const checks = []
  for (let i = 0; counting(cycle, cleanState) && i <= 8; i++) {
    const hd = hdOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12))
    const n = daysBetween(cycle.hefsekTahara.hebrewDate, hd)
    if (n < 1 || n > 7) continue
    const w = bedikaWindows(hd, location.lat, location.lng)
    for (const [type, slot] of Object.entries(SLOTS)) {
      checks.push({
        cycleId: String(cycle._id), dayNumber: n, hebrewDate: hd, type,
        start: +w[slot.start], end: +w[slot.end], result: savedResult(cycle, n, slot.field),
      })
    }
  }
  return { lang, discreet, days: days.slice(0, 14), checks }
}

// מהשעון מתקבל רק "נקייה": לאותה נידה, למשבצת ריקה, ובתוך חלון הזמן.
// כל דבר אחר נרשם רק בטלפון, ורישום שכבר קיים לא נדרס.
export function acceptWatchChecks(cycle, cleanState, incoming) {
  if (!counting(cycle, cleanState)) return []
  const out = []
  for (const c of incoming) {
    const slot = SLOTS[c?.type]
    if (!slot || c.cycleId !== String(cycle._id) || !c.hebrewDate) continue
    const n = daysBetween(cycle.hefsekTahara.hebrewDate, c.hebrewDate)
    if (n !== c.dayNumber || n < 1 || n > 7) continue
    if (savedResult(cycle, n, slot.field) || !(c.at >= c.start && c.at < c.end)) continue
    out.push({ dayNumber: n, hebrewDate: c.hebrewDate, type: c.type, result: 'clean', cycleId: cycle._id })
  }
  return out
}
