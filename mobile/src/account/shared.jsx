import PrivacySheet from '../sheets/PrivacySheet'
import TermsSheet from '../sheets/TermsSheet'
import { useState } from 'react'
import { source, storeManageUrl, storeName } from '../lib/account/config'
import { useAccount } from './AccountGate'
import { DEVICE_KINDS } from '../lib/account/device'
import { tr, LOCALE } from '../lib/i18n'

const MESSAGES = {
  'auth/invalid-credential': tr("המייל או הסיסמה לא נכונים."),
  'auth/wrong-password': tr("הסיסמה לא נכונה."),
  'auth/user-not-found': tr("אין חשבון עם המייל הזה."),
  'auth/email-already-in-use': tr("כבר יש חשבון עם המייל הזה. אפשר להיכנס אליו."),
  'auth/invalid-email': tr("כתובת המייל לא תקינה."),
  'auth/weak-password': tr("הסיסמה חלשה מדי. לפחות 8 תווים, עם אות גדולה ואות קטנה באנגלית ומספר."),
  'auth/too-many-requests': tr("יותר מדי ניסיונות. נסי שוב מאוחר יותר."),
  'auth/network-request-failed': tr("אין חיבור לאינטרנט."),
  network: tr("אין חיבור לאינטרנט."),
}
export const messageOf = (e) => MESSAGES[e?.code] ?? tr("משהו לא הצליח. נסי שוב.")

export function LegalLinks() {
  const [privacy, setPrivacy] = useState(false)
  const [terms, setTerms] = useState(false)
  return (
    <>
      <p className="ac-legal">
        <button type="button" className="underline" onClick={() => setTerms(true)}>{tr("תנאי שימוש")}</button>
        <button type="button" className="underline" onClick={() => setPrivacy(true)}>{tr("מדיניות פרטיות")}</button>
      </p>
      {privacy && <PrivacySheet onClose={() => setPrivacy(false)} />}
      {terms && <TermsSheet onClose={() => setTerms(false)} />}
    </>
  )
}

// מחיקת חשבון מתוך האפליקציה (חובה בחנויות). נתוני המחזור במכשיר לא נמחקים.
export function DeleteAccount() {
  const { deleteAccount } = useAccount()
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

  if (!open) return <button type="button" className="ac-link ac-danger" onClick={() => setOpen(true)}>{tr("מחיקת החשבון")}</button>

  return (
    <form className="ac-delete" onSubmit={submit}>
      <p>
        {source !== 'store' && <><b>{tr("המחיקה מבטלת גם חיוב שנעשה באתר.")}</b>{' '}</>}
        {source !== 'server' && (
          <>{tr("מנוי שנרכש דרך") + " "}{storeName}{" " + tr("לא מתבטל במחיקה; את החיוב מבטלים ב־")}<a href={storeManageUrl} target="_blank" rel="noreferrer">{storeName}</a>.{' '}</>
        )}
        {tr("נתוני המחזור שבמכשיר נשארים.")}
      </p>
      <label>{tr("הסיסמה שלך")}<input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {error && <p className="ac-error" role="alert">{error}</p>}
      <button type="submit" className="ac-btn ac-btn-danger" disabled={busy || !password}>{busy ? tr("מוחק…") : tr("למחוק את החשבון")}</button>
      <button type="button" className="ac-link" onClick={() => setOpen(false)}>{tr("ביטול")}</button>
    </form>
  )
}

// המכשירים המחוברים לחשבון. את המכשיר הנוכחי מפנים ביציאה מהחשבון, לא כאן.
export function DeviceList() {
  const { info, removeDevice } = useAccount()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!info?.devices?.length) return null

  async function remove(id) {
    setBusy(true)
    setError('')
    try { await removeDevice(id) } catch (e) { setError(messageOf(e)) }
    setBusy(false)
  }

  return (
    <>
      <ul className="ac-devices">
        {info.devices.map((d) => (
          <li key={d.id}>
            <span>
              <b>{DEVICE_KINDS[d.kind] ?? tr("מכשיר")}</b>
              <small>{d.id === info.deviceId ? tr("המכשיר הזה") : tr("נראה לאחרונה ב־{0}", new Date(d.lastSeenAt).toLocaleDateString(LOCALE))}</small>
            </span>
            {d.id !== info.deviceId && <button type="button" disabled={busy} onClick={() => remove(d.id)}>{tr("הסרה")}</button>}
          </li>
        ))}
      </ul>
      {error && <p className="ac-error" role="alert">{error}</p>}
    </>
  )
}
