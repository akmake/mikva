import { useEffect, useState } from 'react'
import Icon from './Icon'
import ChabadLogo from './ChabadLogo'
import { hasBorChabad, supervisorsOf } from '../lib/supervision'
import { navLinks } from '../lib/navLinks'
import SuggestSheet from '../sheets/SuggestSheet'

// כרטיס המקווה שנפתח מהמפה: ניווט (Waze / Google / Apple), חיוג, שעות ושירותים.

// מספר בינלאומי (+1-718-…) או ישראלי (0…)
const PHONE_RE = /\+\d[\d-]{8,}\d|0\d(?:[\d-]{6,11})\d/g

// כל המספרים מהשדות "טלפון" ו"איש קשר", עם שם איש הקשר כשקיים
function phonesOf(m) {
  const out = []
  const add = (text, fallback) => {
    const clean = String(text ?? '').replace(/[‎‏]/g, '')
    const numbers = clean.match(PHONE_RE) ?? []
    const name = clean.replace(PHONE_RE, '').replace(/שלוחה\s*\d+/, '').replace(/[-–,:/\s]+$/, '').trim()
    const ext = clean.match(/שלוחה\s*(\d+)/)?.[1]
    for (const n of numbers) {
      if (!out.some((p) => p.number.replace(/-/g, '') === n.replace(/-/g, ''))) {
        out.push({ number: n, label: name || fallback, ext })
      }
    }
  }
  add(m.phone, 'טלפון המקווה')
  add(m.contact, 'איש קשר')
  return out
}

// "חורף: ... קיץ: ... ערב שבת: ..." → שורות מסודרות
const HOURS_KEYS = /(בשעון\s+חורף|בשעון\s+קיץ|חורף|קיץ|ערב שבת וחג|ערב שבת|מוצ["״]ש|ימות החול|ימי חול)\s*:/g
function hoursOf(text) {
  const s = String(text ?? '').trim()
  if (!s) return []
  const marks = [...s.matchAll(HOURS_KEYS)]
  if (!marks.length) return [{ label: null, value: s }]
  const rows = []
  const lead = s.slice(0, marks[0].index).trim()
  if (lead) rows.push({ label: null, value: lead })
  marks.forEach((mk, i) => {
    const value = s.slice(mk.index + mk[0].length, marks[i + 1]?.index ?? s.length).trim()
    // "מוצ״ש: בשעון חורף: ..." — תווית בלי תוכן מצטרפת לשורה הבאה
    const prev = rows[rows.length - 1]
    if (prev && !prev.value) { rows[rows.length - 1] = { label: `${prev.label}, ${mk[1]}`, value }; return }
    rows.push({ label: mk[1], value })
  })
  return rows
}

const SERVICE_WORDS = [
  'הנגשה מלאה', 'הנגשה חלקית', 'חניה', 'אמבטיה', "ג'קוזי", 'מקווה כלים', 'מקווה תורן',
  'בור חב”ד', 'השאלת מגבות', 'מומלץ ע"י נשים', 'חדש ומומלץ',
]
function servicesOf(text) {
  let rest = String(text ?? '')
  const found = []
  for (const w of SERVICE_WORDS) {
    if (rest.includes(w)) { found.push(w); rest = rest.replace(w, ' ') }
  }
  rest = rest.replace(/\s+/g, ' ').trim()
  if (rest.length > 1 && rest !== 'מומלץ') found.push(rest)
  return found
}

const SUPERVISOR = {
  center: 'בפיקוח המרכז הארצי לטהרת המשפחה',
  chabad: 'בפיקוח מרכז מקוואות חב״ד',
}

export default function MikvaCard({ mikva, onClose }) {
  const [fixing, setFixing] = useState(false)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const supervisors = supervisorsOf(mikva)
  const bor = hasBorChabad(mikva)
  const parse = (v) => (typeof v === 'string' ? JSON.parse(v) : v)
  const office = mikva.localOffice ? parse(mikva.localOffice) : null
  const filled = mikva.filledFrom ? parse(mikva.filledFrom) : null
  const phones = phonesOf(mikva)
  const hours = hoursOf(mikva.openingHours)
  const services = servicesOf(mikva.services)
  // כל חלק מבודד לפי השפה שלו, כדי שכתובת באנגלית לא תתהפך
  const where = [mikva.address, mikva.city].filter(Boolean)
  // איש קשר בלי מספר טלפון — עדיין כדאי להציג את שמו
  const contactOnly = mikva.contact && !String(mikva.contact).match(PHONE_RE) ? mikva.contact : null

  return (
    <aside className="mk-card" role="dialog" aria-label={mikva.name}>
      <header className="mk-head">
        <div>
          <h2>{mikva.name}</h2>
          {where.length > 0 && <p>{where.map((w, i) => <span key={w}>{i > 0 && ', '}<bdi>{w}</bdi></span>)}</p>}
        </div>
        <button onClick={onClose} aria-label="סגירה"><Icon name="x" size={22} /></button>
      </header>

      <div className="mk-badges">
        {supervisors.map((s) => (
          <p key={s} className="mk-badge" data-kind={s}>
            {s === 'chabad' ? <ChabadLogo size={20} /> : <Icon name="check" size={15} stroke={2.4} />}
            {SUPERVISOR[s]}
          </p>
        ))}
        {mikva.supervisionNote && (
          <p className="mk-badge" data-kind="bor">
            <Icon name="check" size={15} stroke={2.4} />
            {mikva.supervisionNote}
          </p>
        )}
        {supervisors.length === 0 && !mikva.supervisionNote && (
          <p className="mk-badge" data-kind="none">
            <Icon name="alert" size={15} stroke={2.4} />
            {mikva.source === 'taharat.org.il' ? 'אינו בפיקוח המרכז הארצי, יש לברר מול רבני המקום' : 'לא צוין פיקוח, יש לברר טלפונית'}
          </p>
        )}
        {bor && (
          <p className="mk-badge" data-kind="bor">
            <Icon name="wave" size={15} stroke={2.2} />
            יש בור חב״ד (בור על גבי בור)
          </p>
        )}
      </div>
      {mikva.geoPrecision !== 'exact' && <p className="mk-note">המיקום במפה משוער. הניווט מתבצע לפי הכתובת.</p>}

      <h3>ניווט למקווה</h3>
      <div className="mk-nav">
        {navLinks(mikva).map((l) => (
          <a key={l.key} href={l.href} target="_blank" rel="noreferrer">
            <l.Logo />
            {l.name}
          </a>
        ))}
      </div>

      <h3>התקשרות</h3>
      {phones.length > 0 ? (
        <div className="mk-calls">
          {phones.map((p) => (
            <a key={p.number} href={`tel:${p.number.replace(/-/g, '')}`}>
              <span className="ico"><Icon name="phone" size={20} stroke={1.8} /></span>
              <span className="body">
                <small>{p.label}{p.ext ? `, שלוחה ${p.ext}` : ''}</small>
                <b dir="ltr">{p.number}</b>
              </span>
              <em>חיוג</em>
            </a>
          ))}
        </div>
      ) : (
        <p className="mk-empty">לא פורסם טלפון של המקווה עצמו.</p>
      )}
      {phones.length === 0 && office && (
        <div className="mk-calls">
          <a href={`tel:${office.phone.replace(/-/g, '')}`} data-office="true">
            <span className="ico"><Icon name="phone" size={20} stroke={1.8} /></span>
            <span className="body">
              <small>{office.label}</small>
              <b dir="ltr">{office.phone}</b>
            </span>
            <em>חיוג</em>
          </a>
        </div>
      )}
      {contactOnly && <p className="mk-empty">איש קשר: {contactOnly}</p>}

      <h3>שעות פתיחה</h3>
      {hours.length > 0 ? (
        <dl className="mk-hours">
          {hours.map((h, i) => (
            <div key={i}>
              {h.label && <dt>{h.label}</dt>}
              <dd>{h.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mk-empty">לא רשומות שעות פתיחה.</p>
      )}
      {mikva.hoursNote && <p className="mk-note">{mikva.hoursNote}</p>}
      {mikva.scheduleUrl && (
        <p className="mk-note"><a className="underline" href={mikva.scheduleUrl} target="_blank" rel="noreferrer">לוח השעות המעודכן באתר המקווה</a></p>
      )}
      <p className="mk-note">כדאי להתקשר ולוודא את השעות לפני ההגעה.</p>
      {filled?.sameStreet && <p className="mk-note">חלק מהפרטים נלקחו מרשומה ב־{filled.source} באותו רחוב ({filled.sameStreet}). יש לוודא שזה אותו מקווה.</p>}
      {mikva.addressFrom && <p className="mk-note">הכתובת הושלמה מתוך {mikva.addressFrom}.</p>}
      {mikva.sourceUpdated && <p className="mk-note">הפרטים באתר המקור עודכנו לאחרונה ב־{new Date(mikva.sourceUpdated).toLocaleDateString('he-IL')}, ולכן חשוב לוודא טלפונית.</p>}
      <p className="mk-note">מקור: {mikva.source ?? 'mikvaot.co.il'}{mikva.sourceDate ? `, נאסף ב־${new Date(mikva.sourceDate).toLocaleDateString('he-IL')}` : ''}</p>

      <button className="mk-fix" onClick={() => setFixing(true)}>טעות בפרטים? שליחת עדכון אלינו</button>
      {fixing && <SuggestSheet initial={{ kind: 'תיקון פרטים', city: mikva.city ?? '', name: mikva.name ?? '' }} onClose={() => setFixing(false)} />}

      {services.length > 0 && (
        <>
          <h3>שירותים</h3>
          <ul className="mk-services">{services.map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
    </aside>
  )
}
