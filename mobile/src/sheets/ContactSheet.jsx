import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Sheet } from '../ui/controls'
import { canPost, canWhatsapp, mailLink, postSuggestion, whatsappLink } from '../lib/suggest'
import '../styles/suggest.css'
import { tr } from '../lib/i18n'

const KINDS = ['פנייה', 'בקשה', 'תקלה']

// "צור קשר עם המערכת": פנייה כללית, בקשה לתוספת, או דיווח על תקלה.
export default function ContactSheet({ onClose }) {
  const [form, setForm] = useState({ kind: 'פנייה', name: '', phone: '', details: '' })
  const [state, setState] = useState('edit') // edit | sending | sent | manual | failed
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const ready = form.details.trim()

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
    <Sheet title={tr("צור קשר")} onClose={onClose}>
      {state === 'sent' && (
        <div className="sg-done">
          <p><b>{tr("קיבלנו, תודה.")}</b></p>
          <button type="button" className="sg-main" onClick={onClose}>{tr("סגירה")}</button>
        </div>
      )}

      {(state === 'manual' || state === 'failed') && (
        <div className="sg-done">
          <p>
            {state === 'failed' ? tr("השליחה לא הצליחה. ") : ''}
            {tr("ההודעה מוכנה. ייפתח היישום לשליחה, ושם לוחצים על ״שליחה״.")}
          </p>
          <a className="sg-main" href={mailLink(form)}>{tr("שליחה בדוא״ל")}</a>
          {canWhatsapp && <a className="sg-alt" href={whatsappLink(form)} target="_blank" rel="noreferrer">{tr("שליחה בוואטסאפ")}</a>}
          <button type="button" className="sg-alt" onClick={() => setState('edit')}>{tr("חזרה לעריכה")}</button>
        </div>
      )}

      {(state === 'edit' || state === 'sending') && (
        <form className="sg-form" onSubmit={submit}>
          <p className="sg-lead">{tr("שאלה, בקשה לתוספת או תקלה באפליקציה? כתבו לנו.")}</p>
          <div className="sg-kinds" role="radiogroup" aria-label={tr("סוג הפנייה")}>
            {KINDS.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={form.kind === k} onClick={() => setForm((f) => ({ ...f, kind: k }))}>{tr(k)}</button>
            ))}
          </div>
          <label>{tr("ההודעה")}<textarea rows={5} value={form.details} onChange={set('details')} required /></label>
          <label>{tr("שם (לא חובה)")}<input value={form.name} onChange={set('name')} /></label>
          <label>{tr("טלפון לחזרה (לא חובה)")}<input type="tel" dir="ltr" value={form.phone} onChange={set('phone')} /></label>
          <p className="sg-small">{tr("נשלח רק מה שכתוב בטופס. נתוני המחזור נשארים במכשיר. לשאלה הלכתית פנו לרב.")}</p>
          <button type="submit" className="sg-main" disabled={!ready || state === 'sending'}>
            {state === 'sending' ? tr("שולח…") : tr("שליחה")}
          </button>
        </form>
      )}
    </Sheet>,
    document.body,
  )
}
