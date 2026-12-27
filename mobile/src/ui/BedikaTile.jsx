// בדיקת בוקר ובדיקת ערב כשני "חלונות" לשמיים: זריחה מול ליל ירח. תצוגה בלבד.
import Icon from './Icon'
import { tr } from '../lib/i18n'

const STATE_TEXT = { done: tr("נעשתה"), later: tr("עוד לא הגיע הזמן"), missed: tr("הוחמצה"), open: tr("אפשר עכשיו") }

function Art({ when }) {
  return (
    <svg className="bt-art" viewBox="0 0 64 40" aria-hidden="true">
      {when === 'morning' ? (
        <>
          <path className="bt-glow" d="M16 32 a16 16 0 0 1 32 0 Z" />
          <path className="bt-rays" d="M32 10 V3 M16.5 16.5 L11.5 11.5 M47.5 16.5 L52.5 11.5 M10 29 H3 M54 29 H61" />
          <path className="bt-line" d="M4 34 H60 M16 39 H48" />
        </>
      ) : (
        <>
          <path className="bt-glow" d="M38 5 A15 15 0 1 0 47 29 A12.5 12.5 0 0 1 38 5 Z" />
          <circle className="bt-glow" cx="51" cy="9" r="1.8" />
          <circle className="bt-glow" cx="13" cy="14" r="1.4" />
          <circle className="bt-glow" cx="56" cy="21" r="1.1" />
          <path className="bt-line" d="M4 36 q7 -4 14 0 t14 0 t14 0 t14 0" />
        </>
      )}
    </svg>
  )
}

export default function BedikaTile({ when, title, state, window, onDo, busy }) {
  return (
    <div className="bt" data-when={when} data-state={state}>
      <Art when={when} />
      <h4>{title}</h4>
      <p>{window}</p>
      {state === 'open' ? (
        <button onClick={onDo} disabled={busy} aria-label={tr("{0}: נקייה", title)}>{tr("נקייה")}</button>
      ) : (
        <span className="bt-state">
          {state === 'done' && <Icon name="check" size={15} stroke={2.6} />}
          {state === 'missed' && <Icon name="alert" size={15} stroke={2.2} />}
          {STATE_TEXT[state]}
        </span>
      )}
    </div>
  )
}
