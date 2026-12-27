import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Sheet } from '../ui/controls'
import { canPost, canWhatsapp, mailLink, postSuggestion, whatsappLink } from '../lib/suggest'
import '../styles/suggest.css'

const KINDS = ['מקווה', 'תיקון פרטים']

// טופס "שליחה למערכת": רב או מקווה שחסרים, או פרטים שגויים.
export default function SuggestSheet({ initial, onClose }) {
  const [form, setForm] = useState({ kind: 'מקווה', city: '', name: '', address: '', phone: '', details: '', ...initial })
  const [state, setState] = useState('edit') // edit | sending | sent | manual | failed
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const ready = form.city.trim() && (form.name.trim() || form.address.trim() || form.details.trim())

  async function submit(e) {
    e.preventDefault()
    if (!ready) return
    if (!canPost) { setState('manual'); return }
    setState('sending')
    try {
      await postSuggestion(form)
      setState('sent')
    } catch {
      setState('failed')
    }
  }

  return createPortal(
    <Sheet title="שליחה למערכת" onClose={onClose}>
      {state === 'sent' && (
        <div className="sg-done">
          <p><b>קיבלנו, תודה.</b> נבדוק את הפרטים ונוסיף.</p>
          <button type="button" className="sg-main" onClick={onClose}>סגירה</button>
        </div>
      )}

      {(state === 'manual' || state === 'failed') && (
        <div className="sg-done">
          <p>
            {state === 'failed' ? 'השליחה לא הצליחה. ' : ''}
            ההודעה מוכנה. ייפתח היישום לשליחה, ושם לוחצים על ״שליחה״.
          </p>
          <a className="sg-main" href={mailLink(form)}>שליחה בדוא״ל</a>
          {canWhatsapp && <a className="sg-alt" href={whatsappLink(form)} target="_blank" rel="noreferrer">שליחה בוואטסאפ</a>}
          <button type="button" className="sg-alt" onClick={() => setState('edit')}>חזרה לעריכה</button>
        </div>
      )}

      {(state === 'edit' || state === 'sending') && (
        <form className="sg-form" onSubmit={submit}>
          <p className="sg-lead">חסר מקווה, או שמשהו לא נכון? כתבו לנו ונעדכן.</p>
          <div className="sg-kinds" role="radiogroup" aria-label="סוג ההצעה">
            {KINDS.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={form.kind === k} onClick={() => setForm((f) => ({ ...f, kind: k }))}>{k}</button>
            ))}
          </div>
          <label>עיר<input value={form.city} onChange={set('city')} required /></label>
          <label>{form.kind === 'מקווה' ? 'שם המקווה' : 'שם הרב או המקום'}<input value={form.name} onChange={set('name')} /></label>
          <label>כתובת<input value={form.address} onChange={set('address')} /></label>
          <label>טלפון<input type="tel" dir="ltr" value={form.phone} onChange={set('phone')} /></label>
          <label>פרטים נוספים<textarea rows={3} value={form.details} onChange={set('details')} placeholder="שעות קבלה, תיבה לבדים, מה צריך לתקן" /></label>
          <p className="sg-small">נשלח רק מה שכתוב בטופס. נתוני המחזור נשארים במכשיר.</p>
          <button type="submit" className="sg-main" disabled={!ready || state === 'sending'}>
            {state === 'sending' ? 'שולח…' : 'שליחה'}
          </button>
        </form>
      )}
    </Sheet>,
    document.body,
  )
}
