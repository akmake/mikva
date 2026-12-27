import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Sheet } from '../ui/controls'
import { canPost, canWhatsapp, mailLink, postSuggestion, whatsappLink } from '../lib/suggest'
import { validPhone, validHouse, ravSubmission } from '../lib/rav'
import '../styles/suggest.css'

// הצעת רב למאגר. טלפון וכתובת מדויקת הם חובה, והרב מופיע באפליקציה רק אחרי אישור.
export default function AddRavSheet({ city = '', onClose }) {
  const [form, setForm] = useState({ name: '', phone: '', city, street: '', house: '', hours: '', details: '' })
  const [state, setState] = useState('edit') // edit | sending | sent | manual | failed
  const [tried, setTried] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const errors = {
    name: form.name.trim() ? null : 'חסר שם הרב',
    phone: validPhone(form.phone) ? null : 'חסר מספר טלפון תקין',
    city: form.city.trim() ? null : 'חסרה עיר',
    street: form.street.trim() ? null : 'חסר שם הרחוב',
    house: validHouse(form.house) ? null : 'חסר מספר בית',
  }
  const ready = Object.values(errors).every((e) => !e)
  const sent = ravSubmission(form)
  const error = (key) => tried && errors[key] && <em className="sg-err">{errors[key]}</em>

  async function submit(e) {
    e.preventDefault()
    setTried(true)
    if (!ready) return
    if (!canPost) { setState('manual'); return }
    setState('sending')
    try {
      await postSuggestion(sent)
      setState('sent')
    } catch {
      setState('failed')
    }
  }

  return createPortal(
    <Sheet title="הוספת רב" onClose={onClose}>
      {state === 'sent' && (
        <div className="sg-done">
          <p><b>קיבלנו, תודה.</b> הרב יופיע אחרי שנאשר את הפרטים.</p>
          <button type="button" className="sg-main" onClick={onClose}>סגירה</button>
        </div>
      )}

      {(state === 'manual' || state === 'failed') && (
        <div className="sg-done">
          <p>
            {state === 'failed' ? 'השליחה לא הצליחה. ' : ''}
            ההודעה מוכנה. ייפתח היישום לשליחה, ושם לוחצים על ״שליחה״. הרב יופיע אחרי אישור.
          </p>
          <a className="sg-main" href={mailLink(sent)}>שליחה בדוא״ל</a>
          {canWhatsapp && <a className="sg-alt" href={whatsappLink(sent)} target="_blank" rel="noreferrer">שליחה בוואטסאפ</a>}
          <button type="button" className="sg-alt" onClick={() => setState('edit')}>חזרה לעריכה</button>
        </div>
      )}

      {(state === 'edit' || state === 'sending') && (
        <form className="sg-form" onSubmit={submit} noValidate>
          <p className="sg-lead">הרב יופיע ברשימה אחרי שנבדוק ונאשר. שדות עם * הם חובה.</p>
          <label>שם הרב *<input value={form.name} onChange={set('name')} />{error('name')}</label>
          <label>טלפון *<input type="tel" dir="ltr" inputMode="tel" value={form.phone} onChange={set('phone')} />{error('phone')}</label>
          <label>עיר *<input value={form.city} onChange={set('city')} />{error('city')}</label>
          <div className="sg-pair">
            <label>רחוב *<input value={form.street} onChange={set('street')} />{error('street')}</label>
            <label>מספר בית *<input value={form.house} onChange={set('house')} inputMode="numeric" />{error('house')}</label>
          </div>
          <label>שעות קבלה<input value={form.hours} onChange={set('hours')} /></label>
          <label>פרטים נוספים<textarea rows={2} value={form.details} onChange={set('details')} placeholder="תיבה לבדים, כניסה, קומה" /></label>
          <p className="sg-small">נשלח רק מה שכתוב בטופס. נתוני המחזור נשארים במכשיר.</p>
          <button type="submit" className="sg-main" disabled={state === 'sending'}>
            {state === 'sending' ? 'שולח…' : 'שליחה לאישור'}
          </button>
        </form>
      )}
    </Sheet>,
    document.body,
  )
}
