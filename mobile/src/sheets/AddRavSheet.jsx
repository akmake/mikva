import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Sheet } from '../ui/controls'
import { canPost, canWhatsapp, mailLink, postSuggestion, whatsappLink } from '../lib/suggest'
import { validPhone, validHouse, ravSubmission } from '../lib/rav'
import '../styles/suggest.css'
import { tr } from '../lib/i18n'

// הצעת רב למאגר. טלפון וכתובת מדויקת הם חובה, והרב מופיע באפליקציה רק אחרי אישור.
export default function AddRavSheet({ city = '', onClose }) {
  const [form, setForm] = useState({ name: '', phone: '', city, street: '', house: '', hours: '', details: '' })
  const [state, setState] = useState('edit') // edit | sending | sent | manual | failed
  const [tried, setTried] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const errors = {
    name: form.name.trim() ? null : tr("חסר שם הרב"),
    phone: validPhone(form.phone) ? null : tr("חסר מספר טלפון תקין"),
    city: form.city.trim() ? null : tr("חסרה עיר"),
    street: form.street.trim() ? null : tr("חסר שם הרחוב"),
    house: validHouse(form.house) ? null : tr("חסר מספר בית"),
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
    <Sheet title={tr("הוספת רב")} onClose={onClose}>
      {state === 'sent' && (
        <div className="sg-done">
          <p><b>{tr("קיבלנו, תודה.")}</b>{" " + tr("הרב יופיע אחרי שנאשר את הפרטים.")}</p>
          <button type="button" className="sg-main" onClick={onClose}>{tr("סגירה")}</button>
        </div>
      )}

      {(state === 'manual' || state === 'failed') && (
        <div className="sg-done">
          <p>
            {state === 'failed' ? tr("השליחה לא הצליחה. ") : ''}
            {tr("ההודעה מוכנה. ייפתח היישום לשליחה, ושם לוחצים על ״שליחה״. הרב יופיע אחרי אישור.")}
          </p>
          <a className="sg-main" href={mailLink(sent)}>{tr("שליחה בדוא״ל")}</a>
          {canWhatsapp && <a className="sg-alt" href={whatsappLink(sent)} target="_blank" rel="noreferrer">{tr("שליחה בוואטסאפ")}</a>}
          <button type="button" className="sg-alt" onClick={() => setState('edit')}>{tr("חזרה לעריכה")}</button>
        </div>
      )}

      {(state === 'edit' || state === 'sending') && (
        <form className="sg-form" onSubmit={submit} noValidate>
          <p className="sg-lead">{tr("הרב יופיע ברשימה אחרי שנבדוק ונאשר. שדות עם * הם חובה.")}</p>
          <label>{tr("שם הרב *")}<input value={form.name} onChange={set('name')} />{error('name')}</label>
          <label>{tr("טלפון *")}<input type="tel" dir="ltr" inputMode="tel" value={form.phone} onChange={set('phone')} />{error('phone')}</label>
          <label>{tr("עיר *")}<input value={form.city} onChange={set('city')} />{error('city')}</label>
          <div className="sg-pair">
            <label>{tr("רחוב *")}<input value={form.street} onChange={set('street')} />{error('street')}</label>
            <label>{tr("מספר בית *")}<input value={form.house} onChange={set('house')} inputMode="numeric" />{error('house')}</label>
          </div>
          <label>{tr("שעות קבלה")}<input value={form.hours} onChange={set('hours')} /></label>
          <label>{tr("פרטים נוספים")}<textarea rows={2} value={form.details} onChange={set('details')} placeholder={tr("תיבה לבדים, כניסה, קומה")} /></label>
          <p className="sg-small">{tr("נשלח רק מה שכתוב בטופס. נתוני המחזור נשארים במכשיר.")}</p>
          <button type="submit" className="sg-main" disabled={state === 'sending'}>
            {state === 'sending' ? tr("שולח…") : tr("שליחה לאישור")}
          </button>
        </form>
      )}
    </Sheet>,
    document.body,
  )
}
