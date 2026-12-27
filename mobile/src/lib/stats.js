// סטטיסטיקה של המחזורים. ספירה בלבד — אינה משנה שום חשבון הלכתי.
// מרווח נמדד מתחילת ראייה לתחילת הבאה, באותה פונקציה של מנוע ההפלגה.
import { daysBetween } from './hebrewCalendar.js'
import { haflagaInterval } from './veset/haflagahEngine.js'
import { countsForVeset } from './veset/sourceTypes.js'

const average = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function cycleStats(cycles, todayHD) {
  const periods = (cycles ?? [])
    .map((c) => ({ onset: c.bleedings?.[0], hefsek: c.hefsekTahara?.hebrewDate }))
    .filter((p) => p.onset?.hebrewDate)
    .sort((a, b) => daysBetween(b.onset.hebrewDate, a.onset.hebrewDate))

  // מרווח שעובר על לידה או הפלה אינו מחזור, ולכן אינו נספר
  const intervals = []
  for (let i = 1; i < periods.length; i++) {
    const prev = periods[i - 1].onset
    const cur = periods[i].onset
    if (!countsForVeset(prev) || !countsForVeset(cur)) continue
    const days = haflagaInterval(prev, cur, 'nohag')
    if (days > 0) intervals.push({ from: prev.hebrewDate, to: cur.hebrewDate, days })
  }

  const regular = periods.filter((p) => countsForVeset(p.onset))
  const hefsekDays = regular.filter((p) => p.hefsek).map((p) => daysBetween(p.onset.hebrewDate, p.hefsek) + 1)
  const last = regular.at(-1)?.onset
  const lengths = intervals.map((i) => i.days)

  return {
    count: regular.length,
    intervals,
    average: average(lengths),
    shortest: lengths.length ? Math.min(...lengths) : null,
    longest: lengths.length ? Math.max(...lengths) : null,
    hefsekDay: average(hefsekDays),
    day: regular.filter((p) => p.onset.onah === 'day').length,
    night: regular.filter((p) => p.onset.onah === 'night').length,
    sinceLast: last && todayHD ? daysBetween(last.hebrewDate, todayHD) + 1 : null,
  }
}
