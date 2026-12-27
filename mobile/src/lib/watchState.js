// ── מה השעון מקבל, ומה מקבלים ממנו ─────────────────────────────────────────
// פונקציות טהורות. אין כאן הלכה חדשה: המצב מגיע מלוח הווידג׳ט, החלונות והזריחה
// והשקיעה מאותן פונקציות של מסך הבית, והשעון עצמו לא מחשב כלום.
import { bedikaWindows, hefsekTaharaDay, hefsekWindow } from './cycleCalculator.js'
import { daysBetween, hebrewDateEquals, ONAH_HE } from './hebrewCalendar.js'
import { dayLabel, fmtRange, fmtTime, monthLabel } from './hebrewText.js'
import { holyEvePlan } from './holy.js'
import { inIsraelCoords } from './region.js'
import { buildWidgetSnapshot, hdOf, mikvehDayOf, mikvehEveText, phaseOn } from './reminderPlan.js'
import { tr } from './i18n.js'

const SLOTS = {
  morning: { field: 'morningCheck', start: 'morningStart', end: 'morningEnd' },
  evening: { field: 'eveningCheck', start: 'eveningStart', end: 'eveningEnd' },
}
// מהשעון נרשמים רק סוגים שלא דורשים פרטים נוספים. דם לידה ושאר הסוגים — בטלפון.
export const WATCH_SIGHTINGS = ['veset', 'bedika', 'kesem', 'kinuach']

const noon = (d, offset = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12)
const counting = (cycle, cleanState) => Boolean(
  cycle?.phase === 'counting_7' && cycle.hefsekTahara?.hebrewDate && !cycle.mikveDate?.actual && cleanState?.status !== 'blocked',
)
const savedResult = (cycle, n, field) => {
  const value = (cycle.cleanDays ?? []).find((d) => d.dayNumber === n)?.[field]
  return !value || value === 'not_done' ? null : value === 'clean' ? 'clean' : 'other'
}

// הטבעת שסביב המסך: ימי המתנה (5) או ימים נקיים (7)
function ringOf(cycle, hd, clean) {
  if (clean) return { done: clean, total: 7 }
  const onset = cycle?.latestSighting?.hebrewDate
  if (cycle?.phase !== 'waiting_5_days' || !onset) return null
  return { done: Math.min(5, Math.max(1, daysBetween(onset, hd) + 1)), total: 5 }
}

// נתוני הדשבורד בקטן, ליום אחד: [כותרת, ערך, גוון]. השעון רק מציג.
function factsOf({ cycle, cleanState, vesetConcerns, location }, date, hd) {
  const rows = []
  const add = (label, value, tone = '') => rows.push([label, value, tone])
  const time = (d) => fmtTime(d, location.tz)
  const dateText = (x) => `${dayLabel(x.day)} ${monthLabel(x.year, x.month)}`
  const phase = phaseOn(cycle, cleanState, hd)
  const days = (n) => (n === 1 ? tr("יום אחד") : tr("{0} ימים", n))
  const w = bedikaWindows(hd, location.lat, location.lng)

  if (phase === 'waiting_5_days') add(tr("עד הפסק טהרה"), days(daysBetween(hd, hefsekTaharaDay(cycle.latestSighting.hebrewDate))), 'hot')
  if (phase === 'counting_7' && cycle.hefsekTahara) {
    const n = daysBetween(cycle.hefsekTahara.hebrewDate, hd)
    if (n >= 1 && n <= 7) {
      add(tr("עד הטבילה"), n === 7 ? tr("היום האחרון") : days(7 - n), 'hot')
      add(tr("בדיקת בוקר"), fmtRange(w.morningStart, w.morningEnd, location.tz))
      add(tr("בדיקת ערב"), fmtRange(w.eveningStart, w.eveningEnd, location.tz))
    }
  }
  if (phase === 'waiting_hefsek' || phase === 'blocked') {
    const hefsek = hefsekWindow(hd, location.lat, location.lng)
    add(tr("הפסק טהרה"), fmtRange(hefsek.earliest, hefsek.latest, location.tz), 'hot')
  }

  const concerns = (vesetConcerns ?? []).filter((c) => !c.uprooted)
  const today = concerns.filter((c) => daysBetween(c.hebrewDate, hd) === 0)
  if (today.length) add(tr("חשש ווסת היום"), [...new Set(today.map((c) => ONAH_HE[c.onah]))].join(', '), 'warn')
  else {
    const next = concerns.filter((c) => daysBetween(hd, c.hebrewDate) > 0).sort((a, b) => daysBetween(b.hebrewDate, a.hebrewDate))[0]
    if (next) add(tr("החשש הקרוב"), `${dateText(next.hebrewDate)}, ${ONAH_HE[next.onah]}`)
  }

  const mikveh = mikvehDayOf(cycle, cleanState)
  if (mikveh && daysBetween(hd, mikveh) >= 0) add(tr("ליל הטבילה"), mikvehEveText(mikveh))

  add(tr("זריחה"), time(w.morningEnd))
  add(tr("שקיעה"), time(w.eveningEnd))
  const holy = holyEvePlan({
    now: date, location, abroad: location.abroad ?? !inIsraelCoords(location), candle: cycle?.candleMinutes,
  })
  if (holy) add(`${holy.title} · ${holy.candles.label}`, time(holy.candles.at), 'warn')
  return rows
}

export function buildWatchState(input) {
  const { cycle, cleanState, location, now } = input
  const { lang, discreet, days } = buildWidgetSnapshot(input)
  const checks = []
  for (let i = 0; counting(cycle, cleanState) && i <= 8; i++) {
    const hd = hdOf(noon(now, i))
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
  return {
    lang, discreet, checks,
    days: days.slice(0, 14).map((d, i) => {
      const hd = hdOf(noon(now, i))
      return { ...d, ring: ringOf(cycle, hd, d.clean), facts: discreet ? [] : factsOf(input, noon(now, i), hd) }
    }),
    loc: { lat: location.lat, lng: location.lng }, // חוזר מהשעון עם רישום ראייה
  }
}

// התאריך העברי והעונה של רגע נתון: אחרי השקיעה — ליל היום הבא, לפני הזריחה — לילה.
export function sightingTime(at, loc) {
  const date = new Date(at)
  const w = bedikaWindows(hdOf(noon(date)), loc.lat, loc.lng)
  if (date >= w.eveningEnd) return { hebrewDate: hdOf(noon(date, 1)), onah: 'night' }
  return { hebrewDate: hdOf(noon(date)), onah: date < w.morningEnd ? 'night' : 'day' }
}

function checkAction(cycle, cleanState, c) {
  const slot = SLOTS[c.type]
  if (!slot || !counting(cycle, cleanState) || c.cycleId !== String(cycle._id) || !c.hebrewDate) return null
  const n = daysBetween(cycle.hefsekTahara.hebrewDate, c.hebrewDate)
  if (n !== c.dayNumber || n < 1 || n > 7) return null
  // מתחילת החלון ועד סוף אותו יום
  if (!(c.at >= c.start) || new Date(c.at).toDateString() !== new Date(c.start).toDateString()) return null
  const result = c.result === 'stain' ? 'stain' : c.result === 'clean' ? 'clean' : null
  const saved = savedResult(cycle, n, slot.field)
  // "נמצא דם" מחמיר ולכן מחליף "נקייה"; כל דבר אחר לא דורס רישום קיים
  if (!result || (saved && !(result === 'stain' && saved === 'clean'))) return null
  return { bedika: { dayNumber: n, hebrewDate: c.hebrewDate, type: c.type, result, cycleId: cycle._id } }
}

function sightingAction(sightings, s, now) {
  if (!WATCH_SIGHTINGS.includes(s.sourceType) || !s.loc || !Number.isFinite(s.at) || s.at > now + 10 * 60_000) return null
  const { hebrewDate, onah } = sightingTime(s.at, s.loc)
  // כמו בטלפון: ראייה אחת ליום
  if (sightings.some((x) => hebrewDateEquals(x.hebrewDate, hebrewDate))) return null
  return {
    sighting: {
      gregorianDatetime: new Date(s.at).toISOString(), hebrewDate, onah,
      sourceType: s.sourceType, lat: s.loc.lat, lng: s.loc.lng,
    },
  }
}

// אירוע מהשעון מול המצב הנוכחי: { bedika } / { sighting } / null
export function watchAction(cycle, cleanState, sightings, event, now = Date.now()) {
  if (event?.type === 'sighting') return sightingAction(sightings, event, now)
  return event ? checkAction(cycle, cleanState, event) : null
}
