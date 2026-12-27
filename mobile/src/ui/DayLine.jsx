import Icon from './Icon'
import { fmtClock, fmtTime } from '../lib/hebrewText'
import { tr, DIR } from '../lib/i18n'

// קו היממה העברית: הלילה (מהשקיעה) מימין, ואחריו היום. הסמן הוא "עכשיו",
// ומעליו שעון קטן שנע יחד איתו לאורך הקו.
// night/day = { start, end } · period = 'night' | 'day' · pct = 0..100 בתוך העונה הנוכחית
// span = חלון מסומן על קו היום (למשל הפסק טהרה / בדיקת ערב), { start, end }
export default function DayLine({ night, day, period, pct, now, tz, span }) {
  const dayLen = day?.start && day?.end ? day.end - day.start : 0
  const at = (t) => Math.min(100, Math.max(0, ((t - day.start) / dayLen) * 100))
  // המקום על כל הקו: הלילה הוא החצי הימני, היום החצי השמאלי
  const whole = pct == null ? null : (period === 'night' ? 0 : 50) + pct / 2
  return (
    <div dir={DIR}>
      <div className="dl-track">
        {whole != null && now && (
          <>
            <NowClock now={now} tz={tz} at={whole} />
            {/* הזנב מצביע תמיד על הסמן עצמו, גם כשהשעון נעצר בקצה */}
            <span className="dl-tail" style={{ insetInlineStart: `calc(${whole}% - 5px)` }} />
          </>
        )}
      </div>
      <div className="dl">
        <Half kind="night" name={tr("לילה")} icon="moon" pct={period === 'night' ? pct : null} />
        <Half kind="day" name={tr("יום")} icon="sun" pct={period === 'day' ? pct : null}>
          {span && dayLen > 0 && (
            <span className="dl-span" style={{ insetInlineStart: `${at(span.start)}%`, width: `${Math.max(3, at(span.end) - at(span.start))}%` }} />
          )}
        </Half>
      </div>
      <p className="dl-times">
        <span>{tr("שקיעה") + " "}{fmtTime(night?.start, tz)}</span>
        <span>{tr("זריחה") + " "}{fmtTime(day?.start, tz)}</span>
        <span>{tr("שקיעה") + " "}{fmtTime(day?.end, tz)}</span>
      </p>
    </div>
  )
}

// שעון מחוגים זעיר עם השעה, ממוקם מעל הסמן (ונעצר בקצוות כדי לא לצאת מהקו)
const TAG_W = 104
function NowClock({ now, tz, at }) {
  const { h, m, s } = fmtClock(now, tz)
  const hourDeg = ((Number(h) % 12) + Number(m) / 60) * 30
  const minDeg = Number(m) * 6 + Number(s) / 10
  const secDeg = Number(s) * 6
  return (
    <div
      className="dl-clock"
      style={{ width: TAG_W, insetInlineStart: `clamp(0px, calc(${at}% - ${TAG_W / 2}px), calc(100% - ${TAG_W}px))` }}
      aria-label={tr("עכשיו {0}:{1}", h, m)}
    >
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <circle cx="11" cy="11" r="10" className="face" />
        <line x1="11" y1="11" x2="11" y2="6.2" className="hh" transform={`rotate(${hourDeg} 11 11)`} />
        <line x1="11" y1="11" x2="11" y2="3.8" className="mh" transform={`rotate(${minDeg} 11 11)`} />
        <line x1="11" y1="13" x2="11" y2="3.2" className="sh" transform={`rotate(${secDeg} 11 11)`} />
        <circle cx="11" cy="11" r="1.5" className="pin" />
      </svg>
      <b>{h}:{m}</b>
    </div>
  )
}

function Half({ kind, name, icon, pct, children }) {
  const live = pct != null
  return (
    <div className="dl-half" data-kind={kind} data-live={live}>
      <div className="dl-bar">
        {children}
        {live && <span className="dl-now" style={{ insetInlineStart: `${pct}%` }} />}
      </div>
      <p className="dl-name">
        <Icon name={icon} size={18} stroke={1.8} />
        {name}
        {live && <em>{tr("עכשיו")}</em>}
      </p>
    </div>
  )
}
