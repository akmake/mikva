import { useState } from 'react'
import { PRIVACY_URL, TERMS_URL } from '../lib/account/config'
import { useAccount } from './AccountGate'

const MESSAGES = {
  'auth/invalid-credential': 'המייל או הסיסמה לא נכונים.',
  'auth/wrong-password': 'הסיסמה לא נכונה.',
  'auth/user-not-found': 'אין חשבון עם המייל הזה.',
  'auth/email-already-in-use': 'כבר יש חשבון עם המייל הזה. אפשר להיכנס אליו.',
  'auth/invalid-email': 'כתובת המייל לא תקינה.',
  'auth/weak-password': 'הסיסמה קצרה מדי. לפחות 6 תווים.',
  'auth/too-many-requests': 'יותר מדי ניסיונות. נסי שוב מאוחר יותר.',
  'auth/network-request-failed': 'אין חיבור לאינטרנט.',
  network: 'אין חיבור לאינטרנט.',
}
export const messageOf = (e) => MESSAGES[e?.code] ?? 'משהו לא הצליח. נסי שוב.'

export function LegalLinks() {
  if (!TERMS_URL && !PRIVACY_URL) return null
  return (
    <p className="ac-legal">
      {TERMS_URL && <a href={TERMS_URL} target="_blank" rel="noreferrer">תנאי שימוש</a>}
      {PRIVACY_URL && <a href={PRIVACY_URL} target="_blank" rel="noreferrer">מדיניות פרטיות</a>}
    </p>
  )
}

// מחיקת חשבון מתוך האפליקציה (חובה בחנויות). נתוני המחזור במכשיר לא נמחקים.
export function DeleteAccount() {
  const { deleteAccount, manageUrl, canPurchase } = useAccount()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try { await deleteAccount(password) } catch (err) { setError(messageOf(err)); setBusy(false) }
  }

  if (!open) return <button type="button" className="ac-link ac-danger" onClick={() => setOpen(true)}>מחיקת החשבון</button>

  return (
    <form className="ac-delete" onSubmit={submit}>
      <p>
        <b>מחיקת החשבון לא מבטלת את המנוי.</b>{' '}
        {canPurchase
          ? <>את החיוב מבטלים ב־<a href={manageUrl} target="_blank" rel="noreferrer">Google Play</a>.</>
          : 'את החיוב מבטלים במקום שבו נרשמת.'}{' '}
        נתוני המחזור שבמכשיר נשארים.
      </p>
      <label>הסיסמה שלך<input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {error && <p className="ac-error" role="alert">{error}</p>}
      <button type="submit" className="ac-btn ac-btn-danger" disabled={busy || !password}>{busy ? 'מוחק…' : 'למחוק את החשבון'}</button>
      <button type="button" className="ac-link" onClick={() => setOpen(false)}>ביטול</button>
    </form>
  )
}
