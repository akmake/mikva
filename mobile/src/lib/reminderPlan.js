// ── תכנון התזכורות והנתונים לווידג׳ט ─────────────────────────────────────────
// פונקציה טהורה: מקבלת את מצב המחזור ומחזירה מה להזכיר ומתי. אין כאן הלכה חדשה:
// החלונות והימים מגיעים מאותן פונקציות שמסך הבית משתמש בהן.
import { JewishCalendar } from 'kosher-zmanim'
import { daysBetween, hebrewDateToGregorian, ONAH_HE, DOW_HE } from './hebrewCalendar.js'
import {
  bedikaWindows, hefsekWindow, hefsekTaharaDay, plannedMikvehDay,
} from './cycleCalculator.js'
import { dayLabel, monthLabel, fmtTime } from './hebrewText.js'
import { inIsraelCoords } from './region.js'
import { isEn, tr } from './i18n.js'

export const DEFAULT_REMINDERS = {
  enabled: false,     // מופעל רק אחרי אישור מפורש (והרשאת התראות)
  bedika: true,
  hefsek: true,
  veset: true,
  mikveh: true,
  husband: true,
  shabbat: true,      // לא לצלצל בשבת ובחג
  discreet: false,    // נוסח כללי בהתראה ובווידג׳ט
  lead: 30,           // דקות לפני סוף הזמן
  husbandPhone: '',
}

export const reminderPrefs = (saved) => ({ ...DEFAULT_REMINDERS, ...(saved ?? {}) })

const MIN = 60_000
const HORIZON_DAYS = 40
const MAX_NOTIFICATIONS = 60

const noon = (d, offset = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12)
const atClock = (d, h, m = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)
const sameDay = (a, b) => a.toDateString() === b.toDateString()

export function hdOf(date) {
  const c = new JewishCalendar(date)
  return { year: c.getJewishYear(), month: c.getJewishMonth(), day: c.getJewishDayOfMonth() }
}
const hebrewText = (hd) => `${dayLabel(hd.day)} ${monthLabel(hd.year, hd.month)}`

// ── שבת וחג ──
function isHoly(date, loc) {
  const c = new JewishCalendar(noon(date))
  c.setInIsrael(!(loc.abroad ?? !inIsraelCoords(loc)))
  return c.isAssurBemelacha()
}
const sunsetOf = (date, loc) => hefsekWindow(hdOf(noon(date)), loc.lat, loc.lng).latest

// אם הרגע נופל בשבת או בחג — מחזיר את התאריך של ערב השבת/החג, אחרת null
export function holyEve(at, loc) {
  let day = noon(at)
  const sunset = sunsetOf(day, loc)
  const nextIsHoly = isHoly(noon(day, 1), loc)
  if (nextIsHoly && at >= new Date(+sunset - 45 * MIN)) day = noon(day, 1) // מרווח להדלקת נרות
  else if (!isHoly(day, loc) || at > new Date(+sunset + 40 * MIN)) return null
  while (isHoly(day, loc)) day = noon(day, -1)
  return day
}

// ── מצב ביום נתון ──
export function phaseOn(cycle, cleanState, hd) {
  const onset = cycle?.latestSighting?.hebrewDate
  if (!cycle || !onset || cycle.mikveDate?.actual || cycle.phase === 'tahorah') return 'tahorah'
  if (cycle.phase === 'waiting_5_days') {
    return daysBetween(hefsekTaharaDay(onset), hd) >= 0 ? 'waiting_hefsek' : 'waiting_5_days'
  }
  if (cycle.phase === 'counting_7') {
    if (cleanState?.status === 'blocked') return 'blocked'
    if (cleanState?.complete) return 'waiting_mikveh'
  }
  return cycle.phase
}

export function mikvehDayOf(cycle, cleanState) {
  const hefsek = cycle?.hefsekTahara?.hebrewDate
  if (!hefsek || cycle.mikveDate?.actual || cleanState?.status === 'blocked') return null
  return plannedMikvehDay(hefsek, cleanState?.complete ? cleanState.tovelDay : 7)
}

// ליל הטבילה מתחיל בשקיעה של היום הלועזי שלפני התאריך העברי
export const mikvehEvening = (mikvehHD) => noon(hebrewDateToGregorian(mikvehHD), -1)

// ״יום חמישי בערב״: כך לא טועים לחשוב שהטבילה ביום שאחרי, שנושא את התאריך העברי
export const mikvehEveText = (mikvehHD) => tr("יום {0} בערב", DOW_HE[mikvehEvening(mikvehHD).getDay() + 1])

// האם ליל הטבילה כבר נכנס (שקיעה) והאם כבר עבר (זריחה שאחריו).
// התאריך העברי באפליקציה מתחלף בחצות, ולכן אסור להשוות כאן לפי ״היום״.
export function mikvehNight(mikvehHD, now, { lat, lng }) {
  return {
    started: now >= sunsetOf(mikvehEvening(mikvehHD), { lat, lng }),
    passed: now >= bedikaWindows(mikvehHD, lat, lng).morningEnd,
  }
}

// ── האירועים: כל אחד עם שעת תזכורת, ומועד אחרון לתצוגה בווידג׳ט ──
function collectEvents({ cycle, cleanState, vesetConcerns, location, now, prefs }) {
  const { lat, lng, tz } = location
  const lead = prefs.lead * MIN
  const events = []
  const add = (kind, title, body, at, until) => events.push({ kind, title, body, at, until })
  const mikvehHD = mikvehDayOf(cycle, cleanState)
  let hefsekDays = 0

  for (let i = 0; i <= HORIZON_DAYS; i++) {
    const date = noon(now, i)
    const hd = hdOf(date)
    const phase = phaseOn(cycle, cleanState, hd)

    if (prefs.bedika && phase === 'counting_7' && cycle.hefsekTahara) {
      const n = daysBetween(cycle.hefsekTahara.hebrewDate, hd)
      if (n >= 1 && n <= 7) {
        const rec = (cycle.cleanDays ?? []).find((d) => d.dayNumber === n)
        const w = bedikaWindows(hd, lat, lng)
        for (const [field, label, end] of [
          ['morningCheck', tr("בוקר"), w.morningEnd], ['eveningCheck', tr("ערב"), w.eveningEnd],
        ]) {
          if (rec?.[field] === 'clean') continue
          add('bedika', tr("בדיקת {0}", label), tr("יום {0} מתוך 7, עד {1}", n, fmtTime(end, tz)), new Date(+end - lead), end)
        }
      }
    }

    // הפסק טהרה: מזכירים בשלושת הימים הראשונים שבהם אפשר
    if (prefs.hefsek && (phase === 'waiting_hefsek' || phase === 'blocked') && hefsekDays < 3) {
      hefsekDays++
      const w = hefsekWindow(hd, lat, lng)
      add('hefsek', tr("הפסק טהרה"), tr("אפשר מ-{0} עד {1}", fmtTime(w.earliest, tz), fmtTime(w.latest, tz)),
        new Date(+w.latest - lead), w.latest)
    }

    if (prefs.veset) {
      const seen = new Set()
      for (const c of vesetConcerns ?? []) {
        if (c.uprooted || daysBetween(c.hebrewDate, hd) !== 0 || seen.has(c.onah)) continue
        seen.add(c.onah)
        const w = hefsekWindow(hd, lat, lng)
        const sunrise = bedikaWindows(hd, lat, lng).morningEnd
        // עונת היום: בזריחה. עונת הלילה או יממה: לפני השקיעה של אתמול
        const start = c.onah === 'day' ? sunrise : sunsetOf(noon(date, -1), location)
        const at = c.onah === 'day' ? sunrise : new Date(+start - lead)
        add('veset', tr("חשש ווסת"), `${ONAH_HE[c.onah]}, ${hebrewText(hd)}`, at,
          c.onah === 'night' ? sunrise : w.latest)
      }
    }
  }

  if (mikvehHD) {
    const eve = mikvehEvening(mikvehHD)
    const sunset = sunsetOf(eve, location)
    if (prefs.mikveh) {
      add('mikveh', tr("הערב ליל הטבילה"), tr("רשימת ההכנה לטבילה מחכה באפליקציה"), atClock(eve, 9), sunset)
      add('mikveh', tr("טבילה הלילה"), tr("שקיעה ב-{0}", fmtTime(sunset, tz)), new Date(+sunset - lead), new Date(+sunset + 6 * 60 * MIN))
    }
    if (prefs.husband) {
      // בשבת אי אפשר לקנות: התזכורת עוברת לערב השבת
      let day = eve
      while (isHoly(day, location)) day = noon(day, -1)
      add('husband', tr("מתנה ליום המקווה"), tr("אפשר לשלוח לבעל תזכורת מתוך האפליקציה"), atClock(day, 8, 30), sunset)
    }
  }

  return events.filter((e) => e.until > now).sort((a, b) => a.at - b.at)
}

// ── התראות: בלי שבת וחג, ותזכורת אחת מרוכזת לפני ──
export function planNotifications(input) {
  const { location, now, prefs } = input
  if (!prefs.enabled) return []
  const list = []
  const eves = new Map()

  for (const e of collectEvents(input)) {
    const eve = prefs.shabbat ? holyEve(e.at, location) : null
    if (!eve) { list.push(e); continue }
    const key = eve.toDateString()
    if (!eves.has(key)) eves.set(key, { eve, events: [] })
    eves.get(key).events.push(e)
  }

  for (const { eve, events } of eves.values()) {
    const at = new Date(+sunsetOf(eve, location) - 120 * MIN)
    const titles = [...new Set(events.map((e) => (e.kind === 'mikveh' ? tr("ליל הטבילה") : e.title)))]
    list.push({ kind: 'eve', title: tr("לפני כניסת השבת/החג"), body: tr("בהמשך: {0}", titles.join(', ')), at })
  }

  return list
    .filter((e) => e.at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_NOTIFICATIONS)
    .map((e, i) => ({
      id: i + 1,
      at: e.at,
      title: prefs.discreet ? tr("תזכורת") : e.title,
      body: prefs.discreet ? tr("יש לך תזכורת באפליקציה") : e.body,
    }))
}

// ── לוח המצב לווידג׳ט ──
// ימים קדימה + המשימות הקרובות. הצד הנייטיב רק בוחר לפי השעה, בלי לחשב כלום.
const PHASE_LABEL = {
  tahorah: tr("טהורה"), waiting_5_days: tr("ימי המתנה"), waiting_hefsek: tr("ממתינה להפסק טהרה"),
  counting_7: tr("שבעה נקיים"), waiting_mikveh: tr("מוכנה לטבילה"), blocked: tr("נמצא דם, הספירה נפסקה"),
}

export function buildWidgetSnapshot(input) {
  const { cycle, cleanState, vesetConcerns, location, now, prefs } = input
  const mikvehHD = mikvehDayOf(cycle, cleanState)
  const concerns = (vesetConcerns ?? []).filter((c) => !c.uprooted)

  const days = []
  for (let i = 0; i <= HORIZON_DAYS; i++) {
    const date = noon(now, i)
    const hd = hdOf(date)
    const phase = phaseOn(cycle, cleanState, hd)
    const today = concerns.filter((c) => daysBetween(c.hebrewDate, hd) === 0)
    const level = phase !== 'tahorah' ? 'red' : today.length ? 'amber' : 'green'
    let detail = ''
    let clean = 0 // יום בספירת שבעה נקיים, לטיפות בווידג׳ט

    if (mikvehHD && sameDay(date, mikvehEvening(mikvehHD))) {
      detail = tr("הערב ליל הטבילה")
      clean = phase === 'counting_7' ? 7 : 0
    }
    else if (phase === 'counting_7') {
      const n = daysBetween(cycle.hefsekTahara.hebrewDate, hd)
      detail = n >= 1 && n <= 7 ? tr("יום {0} מתוך 7", n) : ''
      clean = n >= 1 && n <= 7 ? n : 0
    } else if (phase === 'waiting_5_days') {
      const left = daysBetween(hd, hefsekTaharaDay(cycle.latestSighting.hebrewDate))
      detail = left === 1 ? tr("מחר אפשר הפסק טהרה") : tr("עוד {0} ימים להפסק טהרה", left)
    } else if (phase === 'waiting_hefsek') detail = tr("אפשר לעשות הפסק טהרה")
    else if (today.length) detail = tr("חשש ווסת היום: {0}", [...new Set(today.map((c) => ONAH_HE[c.onah]))].join(', '))
    else if (phase === 'tahorah') {
      const next = concerns
        .filter((c) => daysBetween(hd, c.hebrewDate) > 0)
        .sort((a, b) => daysBetween(b.hebrewDate, a.hebrewDate))[0]
      if (next) detail = tr("החשש הבא: {0}", hebrewText(next.hebrewDate))
    }

    days.push({
      from: +atClock(date, 0),
      date: tr("יום {0}, {1}", DOW_HE[date.getDay() + 1], hebrewText(hd)),
      status: PHASE_LABEL[phase] ?? PHASE_LABEL.tahorah,
      detail,
      level,
      clean,
    })
  }

  const tasks = collectEvents(input)
    .filter((e) => e.kind !== 'husband')
    .sort((a, b) => a.until - b.until)
    .slice(0, 40)
    .map((e) => ({
      title: e.title,
      day: tr("יום {0}", DOW_HE[e.until.getDay() + 1]),
      time: fmtTime(e.until, location.tz),
      date: +atClock(e.until, 0),
      until: +e.until,
      kind: e.kind,
    }))

  return { lang: isEn ? 'en' : 'he', discreet: prefs.discreet, days, tasks }
}

// ── תזכורת לבעל: קישור ליומן גוגל, נשלח בוואטסאפ ──
export function husbandMessage(mikvehHD, phone = '', location = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }) {
  let day = mikvehEvening(mikvehHD)
  while (isHoly(day, location)) day = noon(day, -1) // בשבת ובחג לא קונים: מקדימים לערב
  const ymd = `${day.getFullYear()}${String(day.getMonth() + 1).padStart(2, '0')}${String(day.getDate()).padStart(2, '0')}`
  const time = day.getDay() === 5 ? ['100000', '103000'] : ['130000', '133000']
  const calendar = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
    action: 'TEMPLATE',
    text: tr("לא לשכוח מתנה 🎁"),
    dates: `${ymd}T${time[0]}/${ymd}T${time[1]}`,
    ctz: location.tz,
  })
  const when = tr("יום {0} {1}.{2}", DOW_HE[day.getDay() + 1], day.getDate(), day.getMonth() + 1)
  const text = tr("תזכורת קטנה: ב{0} לא לשכוח מתנה 🎁\nלהוספה ליומן:\n{1}", when, calendar)
  const digits = phone.replace(/\D/g, '').replace(/^0/, '972')
  return { day, text, calendar, url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}` }
}
