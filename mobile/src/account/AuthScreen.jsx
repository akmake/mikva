import { useState } from 'react'
import { useAccount } from './AccountGate'
import { LegalLinks, messageOf } from './shared'
import { Moon, Stars } from '../ui/Sky'
import Waterline from '../ui/Waterline'
import { passwordRule, strongPassword } from '../lib/password'
import LangSwitch from '../ui/LangSwitch'
import { tr, DIR } from '../lib/i18n'

const TITLES = { signin: tr("כניסה"), signup: tr("יצירת חשבון"), reset: tr("איפוס סיסמה") }

export default function AuthScreen() {
  const { signIn, signUp, resetPassword } = useAccount()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  const go = (next) => { setMode(next); setError(''); setNote('') }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNote('')
    try {
      if (mode === 'signup' && !strongPassword(password)) throw Object.assign(new Error(), { code: 'auth/weak-password' })
      if (mode === 'signin') await signIn(email.trim(), password)
      else if (mode === 'signup') await signUp(email.trim(), password)
      else {
        await resetPassword(email.trim())
        setNote(tr("אם יש חשבון עם המייל הזה, נשלח אליו קישור לאיפוס."))
      }
    } catch (err) {
      setError(messageOf(err))
    }
    setBusy(false)
  }

  return (
    <div className="ac" dir={DIR}>
      <LangSwitch className="ac-link" />
      <header className="ac-sky">
        <Stars />
        <Moon date={new Date()} size={64} />
        <h1>{tr("טהרה")}</h1>
        <p>{tr("לוח טהרת המשפחה")}</p>
        <Waterline />
      </header>

      <main className="ac-body">
        <h2>{TITLES[mode]}</h2>
        <form onSubmit={submit}>
          <label>{tr("מייל")}<input type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          {mode !== 'reset' && (
            <label>{tr("סיסמה")}<input type="password" dir="ltr" minLength={mode === 'signup' ? 8 : 6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          )}
          {mode === 'signup' && <p className="ac-small">{passwordRule()}</p>}
          {error && <p className="ac-error" role="alert">{error}</p>}
          {note && <p className="ac-note" role="status">{note}</p>}
          <button type="submit" className="ac-btn" disabled={busy}>
            {busy ? tr("רגע…") : mode === 'reset' ? tr("שליחת קישור") : TITLES[mode]}
          </button>
        </form>

        {mode === 'signin' && (
          <>
            <button type="button" className="ac-btn ac-btn-quiet" onClick={() => go('signup')}>{tr("אין לי חשבון")}</button>
            <button type="button" className="ac-link" onClick={() => go('reset')}>{tr("שכחתי סיסמה")}</button>
          </>
        )}
        {mode !== 'signin' && <button type="button" className="ac-link" onClick={() => go('signin')}>{tr("יש לי חשבון, לכניסה")}</button>}

        <p className="ac-small">{tr("השימוש באפליקציה במנוי בתשלום. נתוני המחזור נשארים במכשיר; אם תפעילי גיבוי או סנכרון, הם נשמרים מוצפנים.")}</p>
        <p className="ac-small">{tr("אין חובה חוקית למסור את הפרטים. הם משמשים לפתיחת החשבון ולניהול המנוי, לפי מדיניות הפרטיות.")}</p>
        <LegalLinks />
      </main>
    </div>
  )
}
