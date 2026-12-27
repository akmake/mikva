import { useState } from 'react'
import { useAccount } from './AccountGate'
import { LegalLinks, messageOf } from './shared'
import { Moon, Stars } from '../ui/Sky'
import Waterline from '../ui/Waterline'

const TITLES = { signin: 'כניסה', signup: 'יצירת חשבון', reset: 'איפוס סיסמה' }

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
      if (mode === 'signin') await signIn(email.trim(), password)
      else if (mode === 'signup') await signUp(email.trim(), password)
      else {
        await resetPassword(email.trim())
        setNote('אם יש חשבון עם המייל הזה, נשלח אליו קישור לאיפוס.')
      }
    } catch (err) {
      setError(messageOf(err))
    }
    setBusy(false)
  }

  return (
    <div className="ac" dir="rtl">
      <header className="ac-sky">
        <Stars />
        <Moon date={new Date()} size={64} />
        <h1>טהרה</h1>
        <p>לוח טהרת המשפחה</p>
        <Waterline />
      </header>

      <main className="ac-body">
        <h2>{TITLES[mode]}</h2>
        <form onSubmit={submit}>
          <label>מייל<input type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          {mode !== 'reset' && (
            <label>סיסמה<input type="password" dir="ltr" minLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          )}
          {error && <p className="ac-error" role="alert">{error}</p>}
          {note && <p className="ac-note" role="status">{note}</p>}
          <button type="submit" className="ac-btn" disabled={busy}>
            {busy ? 'רגע…' : mode === 'reset' ? 'שליחת קישור' : TITLES[mode]}
          </button>
        </form>

        {mode === 'signin' && (
          <>
            <button type="button" className="ac-btn ac-btn-quiet" onClick={() => go('signup')}>אין לי חשבון</button>
            <button type="button" className="ac-link" onClick={() => go('reset')}>שכחתי סיסמה</button>
          </>
        )}
        {mode !== 'signin' && <button type="button" className="ac-link" onClick={() => go('signin')}>יש לי חשבון, לכניסה</button>}

        <p className="ac-small">השימוש באפליקציה במנוי בתשלום. נתוני המחזור נשארים במכשיר; לחשבון נשמרים המייל והמנוי בלבד.</p>
        <LegalLinks />
      </main>
    </div>
  )
}
