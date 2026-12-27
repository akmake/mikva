import { useEffect, useRef, useState } from 'react'
import { useAccount } from '../account/AccountGate'
import { checkPin, hasLock, removePin } from '../lib/lock'
import { clearAll } from '../lib/localStore'
import { forgetDrive } from '../lib/drive'
import { forgetSync } from '../lib/sync'
import PinPad from './PinPad'
import { Moon, Stars } from './Sky'
import '../styles/lock.css'
import { tr } from '../lib/i18n'

const AWAY = 30_000 // יציאה קצרה (למשל לניווט) לא נועלת מחדש

export default function LockGate({ children }) {
  const [state, setState] = useState('checking') // checking | locked | open
  const opened = useRef(false)
  const hiddenAt = useRef(0)
  if (state === 'open') opened.current = true

  useEffect(() => {
    hasLock().then((locked) => setState(locked ? 'locked' : 'open'))
    const onShow = () => {
      if (document.visibilityState === 'hidden') { hiddenAt.current = Date.now(); return }
      if (hiddenAt.current && Date.now() - hiddenAt.current > AWAY) {
        hasLock().then((locked) => locked && setState('locked'))
      }
    }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])

  if (state === 'checking') return null
  return (
    <>
      {/* אחרי שנפתח פעם אחת, התוכן נשאר טעון מתחת למסך הנעילה */}
      {opened.current && <div inert={state === 'locked' ? '' : undefined}>{children}</div>}
      {state === 'locked' && <LockScreen onOpen={() => setState('open')} />}
    </>
  )
}

function LockScreen({ onOpen }) {
  const [forgot, setForgot] = useState(false)

  async function tryPin(pin) {
    const result = await checkPin(pin)
    if (result.ok) { onOpen(); return }
    return result.wait ? tr("יותר מדי ניסיונות. אפשר לנסות שוב בעוד {0} שניות.", result.wait) : tr("הקוד לא נכון.")
  }

  return (
    <div className="lock" role="dialog" aria-modal="true" aria-label={tr("האפליקציה נעולה")}>
      <Stars />
      <Moon date={new Date()} size={56} />
      {forgot ? <Forgot onOpen={onOpen} onBack={() => setForgot(false)} /> : (
        <>
          <h1>{tr("הקוד שלך")}</h1>
          <PinPad onPin={tryPin} />
          <button type="button" className="lock-link" onClick={() => setForgot(true)}>{tr("שכחתי את הקוד")}</button>
        </>
      )}
    </div>
  )
}

// שכחה: עם חשבון מאמתים בסיסמה בלי לאבד נתונים; בלי חשבון אפשר רק למחוק הכול.
function Forgot({ onOpen, onBack }) {
  const account = useAccount()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sure, setSure] = useState(false)

  async function byPassword(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await account.verifyPassword(password)
      await removePin()
      onOpen()
    } catch {
      setError(tr("הסיסמה לא נכונה, או שאין חיבור לאינטרנט."))
      setBusy(false)
    }
  }

  async function erase() {
    await forgetDrive() // שלא נדרוס את הגיבוי שבדרייב
    await forgetSync() // ושמחיקה כאן לא תמחק את הנתונים במכשיר השני
    await clearAll()
    await removePin()
    window.location.reload()
  }

  return (
    <div className="lock-forgot">
      <h1>{tr("שכחת את הקוד")}</h1>
      {account.enabled ? (
        <form onSubmit={byPassword}>
          <p>{tr("הקלידי את הסיסמה של החשבון, והקוד יוסר. הנתונים נשארים.")}</p>
          <input type="password" dir="ltr" autoComplete="current-password" aria-label={tr("סיסמת החשבון")} value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="pin-error" role="alert">{error}</p>}
          <button type="submit" className="lock-btn" disabled={busy}>{tr("להסיר את הקוד")}</button>
        </form>
      ) : (
        <>
          <p>{tr("בלי הקוד אפשר להיכנס רק אחרי מחיקת כל הנתונים במכשיר. אם שמרת גיבוי, אפשר לשחזר ממנו אחר כך.")}</p>
          {sure
            ? <button type="button" className="lock-btn lock-btn-danger" onClick={erase}>{tr("כן, למחוק הכול. אי אפשר לבטל")}</button>
            : <button type="button" className="lock-btn" onClick={() => setSure(true)}>{tr("למחוק את כל הנתונים")}</button>}
        </>
      )}
      <button type="button" className="lock-link" onClick={onBack}>{tr("חזרה")}</button>
    </div>
  )
}
