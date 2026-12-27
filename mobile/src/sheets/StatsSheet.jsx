import { useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Sheet } from '../ui/controls'
import { cycleStats } from '../lib/stats'
import { todayHebrew } from '../lib/hebrewCalendar'
import { dayLabel, monthLabel } from '../lib/hebrewText'
import '../styles/stats.css'

const num = (v) => (v == null ? '–' : Number.isInteger(v) ? v : v.toFixed(1))
const dateOf = (hd) => `${dayLabel(hd.day)} ${monthLabel(hd.year, hd.month)}`

export default function StatsSheet({ cycles, onClose }) {
  const s = useMemo(() => cycleStats(cycles, todayHebrew()), [cycles])
  const shown = s.intervals.slice(-12).reverse()
  const scale = Math.max(s.longest ?? 0, 1)

  return createPortal(
    <Sheet title="סטטיסטיקה" onClose={onClose}>
      {s.count === 0 ? (
        <p className="st-empty">עדיין אין ראיות רשומות. אחרי שתרשמי ראייה, הנתונים יופיעו כאן.</p>
      ) : (
        <div className="st">
          <div className="st-hero">
            <b>{num(s.average)}</b>
            <span>{s.average == null ? 'אחרי שתי ראיות יחושב כאן המרווח הממוצע' : 'ימים בממוצע בין ראייה לראייה'}</span>
          </div>

          <dl className="st-grid">
            <div><dt>הקצר ביותר</dt><dd>{num(s.shortest)}</dd></div>
            <div><dt>הארוך ביותר</dt><dd>{num(s.longest)}</dd></div>
            <div><dt>ראיות שנרשמו</dt><dd>{s.count}</dd></div>
            <div><dt>יום ההפסק בממוצע</dt><dd>{num(s.hefsekDay)}</dd></div>
            <div><dt>התחילו ביום</dt><dd>{s.day}</dd></div>
            <div><dt>התחילו בלילה</dt><dd>{s.night}</dd></div>
          </dl>

          {s.sinceLast != null && <p className="st-since">היום הוא היום ה־<b>{s.sinceLast}</b> מתחילת הראייה האחרונה.</p>}

          {shown.length > 0 && (
            <section>
              <h3 className="sec-h">המרווחים האחרונים</h3>
              <ul className="st-bars">
                {shown.map((i) => (
                  <li key={`${i.to.year}-${i.to.month}-${i.to.day}`}>
                    <span>{dateOf(i.to)}</span>
                    <i><em style={{ width: `${(i.days / scale) * 100}%` }} /></i>
                    <b>{i.days}</b>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="st-note">
            המרווח נספר מתחילת ראייה לתחילת הראייה הבאה. מרווח שיש בו לידה או הפלה אינו נספר.
            הנתונים לידיעה בלבד ואינם קובעים וסת; ימי הפרישה מופיעים בלוח.
          </p>
        </div>
      )}
    </Sheet>,
    document.body,
  )
}
