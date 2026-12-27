// שבת ויום טוב: הדלקת נרות, עירוב תבשילין, ומה קורה כשליל הטבילה סמוך להם.
// הנוסח כאן זהיר בכוונה: מזכיר מה להכין, ומפנה לרב בכל מקרה מיוחד.
import { JewishCalendar } from 'kosher-zmanim'
import { getZmanimForDate } from './hebrewCalendar.js'
import { holidayLabel } from './hebrewText.js'
import { tr } from './i18n.js'

const MIN = 60_000
export const noonOf = (d, offset = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12)

function calOf(date, abroad) {
  const c = new JewishCalendar(noonOf(date))
  c.setInIsrael(!abroad)
  return c
}

export const isHoly = (date, abroad) => calOf(date, abroad).isAssurBemelacha()
const holyName = (date, abroad) => holidayLabel(calOf(date, abroad), abroad) ?? tr("שבת קודש")

// "אוטומטי": 40 דקות בירושלים, 18 בשאר המקומות
export function candleMinutes(setting, location) {
  if (setting && setting !== 'auto') return Number(setting)
  const jerusalem = Math.abs(location.lat - 31.778) < 0.09 && Math.abs(location.lng - 35.21) < 0.11
  return jerusalem ? 40 : 18
}

// כרטיס "ערב שבת / ערב חג": null אם מחר יום רגיל
export function holyEvePlan({ now, location, abroad, candle }) {
  const today = noonOf(now)
  const next = noonOf(now, 1)
  if (!isHoly(next, abroad)) return null

  const run = [] // הימים הקדושים הרצופים שמתחילים הערב
  for (let i = 1; i <= 3 && isHoly(noonOf(now, i), abroad); i++) run.push(noonOf(now, i))

  const z = getZmanimForDate(today, location.lat, location.lng)
  const todayHoly = isHoly(today, abroad)
  const beforeSunset = !todayHoly || next.getDay() === 6
  const at = beforeSunset ? new Date(+z.sunset - candleMinutes(candle, location) * MIN) : z.tzais
  const candles = !todayHoly
    ? { label: tr("הדלקת נרות"), at }
    : beforeSunset
      ? { label: tr("הדלקה מאש קיימת, לפני"), at }
      : { label: tr("הדלקה מאש קיימת, אחרי"), at }

  // ההדלקה שלפני השקיעה כבר עברה מזמן: לא מציגים שעה ישנה
  if (beforeSunset && +now > +at + 40 * MIN) return null

  // עירוב תבשילין: יום טוב שחל ביום שישי, ומכינים בערב החג
  const eruv = !todayHoly && run.some((d) => d.getDay() === 5)

  const name = holyName(next, abroad)
  const yomTov = calOf(next, abroad).isYomTovAssurBemelacha()
  // כשהיום עצמו כבר קדוש אין "ערב": זה הלילה שאחריו
  const title = !yomTov ? tr("ערב שבת") : todayHoly ? tr("הלילה: {0}", name) : tr("ערב {0}", name)
  return {
    title,
    name,
    candles,
    eruv,
    days: run.length,
    yomTov,
  }
}

// ליל הטבילה (evening = התאריך הלועזי שבערבו טובלים) ביחס לשבת ולחג
export function mikvehHolyNote(evening, abroad) {
  const eveHoly = isHoly(evening, abroad)            // היום שלפני הליל
  const nightHoly = isHoly(noonOf(evening, 1), abroad) // היום שהליל שייך לו
  if (!eveHoly && !nightHoly) return null
  const nightName = noonOf(evening, 1).getDay() === 6 ? tr("שבת") : tr("חג")
  if (!eveHoly) {
    return {
      title: tr("ליל הטבילה הוא ליל {0}", nightName),
      text: tr("את החפיפה עושים ביום, לפני הדלקת הנרות. כדאי לתאם מראש עם המקווה איך ומתי מגיעים."),
    }
  }
  if (!nightHoly) {
    return {
      title: evening.getDay() === 6 ? tr("ליל הטבילה במוצאי שבת") : tr("ליל הטבילה במוצאי חג"),
      text: tr("כדאי להתכונן מבעוד מועד, לפני כניסת השבת או החג, ולברר עם רב מה עושים מראש ומה בליל הטבילה."),
    }
  }
  return {
    title: tr("ליל הטבילה בתוך ימים קדושים רצופים"),
    text: tr("יש לכך דינים מיוחדים. שאלי רב לפני כניסת החג הראשון."),
  }
}
