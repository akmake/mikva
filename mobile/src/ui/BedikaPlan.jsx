import { JewishCalendar } from 'kosher-zmanim'
import { addHebrewDays } from '../lib/hebrewCalendar'
import { firstCleanDay } from '../lib/cycleCalculator'
import { dayLabel, WEEKDAY_SHORT } from '../lib/hebrewText'
import Icon from './Icon'
import { tr } from '../lib/i18n'

// "ימי הבדיקה": 7 ימי הנקיים כשורה אחת — לכל יום בדיקת בוקר ובדיקת ערב עם מצב
// (נעשתה / הוחמצה / נמצא דם / פתוחה עכשיו / עוד לא). הנתונים הם הרשומות הקיימות
// (cleanDays) בלבד; כאן רק תצוגה.
// hefsekHD = תאריך הפסק הטהרה · cleanDays = cycle.cleanDays · todayNum = מספר יום הנקי של היום
// todayMorning / todayEvening = מצב היום: done | open | missed | later
export default function BedikaPlan({ hefsekHD, cleanDays = [], todayNum, todayMorning, todayEvening }) {
  const first = firstCleanDay(hefsekHD)
  const days = Array.from({ length: 7 }, (_, i) => {
    const hd = addHebrewDays(first, i)
    const jc = new JewishCalendar()
    jc.setJewishDate(hd.year, hd.month, hd.day)
    const n = i + 1
    const rec = cleanDays.find((d) => d.dayNumber === n)
    const slot = (check, todayState) => {
      if (check === 'clean') return 'done'
      if (check && check !== 'not_done') return 'stain'
      if (n < todayNum) return 'missed'
      if (n === todayNum) return todayState
      return 'later'
    }
    return {
      n, hd, dow: WEEKDAY_SHORT[jc.getDayOfWeek() - 1], isToday: n === todayNum,
      morning: slot(rec?.morningCheck, todayMorning),
      evening: slot(rec?.eveningCheck, todayEvening),
    }
  })

  return (
    <div className="bedika-plan" role="list" aria-label={tr("ימי הבדיקה")}>
      {days.map((d) => (
        <div key={d.n} className="bp-col" data-today={d.isToday} role="listitem"
          aria-label={tr("יום {0}: בוקר {1}, ערב {2}", d.n, LABEL[d.morning], LABEL[d.evening])}>
          <span className="bp-dow">{d.dow}</span>
          <strong className="bp-day">{dayLabel(d.hd.day)}</strong>
          <Slot state={d.morning} icon="sunrise" />
          <Slot state={d.evening} icon="moon" />
        </div>
      ))}
    </div>
  )
}

const LABEL = { done: tr("נעשתה"), stain: tr("נמצא דם"), missed: tr("הוחמצה"), open: tr("פתוחה עכשיו"), later: tr("עוד לא") }

function Slot({ state, icon }) {
  const glyph = state === 'done' ? 'check' : state === 'stain' ? 'drop' : state === 'missed' ? 'x' : icon
  return (
    <span className="bp-slot" data-state={state}>
      <Icon name={glyph} size={14} stroke={state === 'later' ? 1.4 : 2} />
    </span>
  )
}
