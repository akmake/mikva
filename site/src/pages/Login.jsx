import { useState } from 'react'
import { Navigate, useSearchParams, Link } from 'react-router-dom'
import { Page, useSite } from '../App'
import { messageOf } from '../api'
import { PASSWORD_RULE, strongPassword } from '../password'

const TITLES = { signin: 'כניסה', signup: 'יצירת חשבון', reset: 'איפוס סיסמה' }

export default function Login() {
  const { auth, user } = useSite()
  const [params] = useSearchParams()
  const plan = ['monthly', 'annual'].includes(params.get('plan')) ? params.get('plan') : null
  const [mode, setMode] = useState(plan ? 'signup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  if (user) return <Navigate to={plan ? `/account?plan=${plan}` : '/account'} replace />

  const go = (next) => { setMode(next); setError(''); setNote('') }

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(''); setNote('')
    try {
      if (mode === 'signin') await auth.signIn(email.trim(), password)
      else if (mode === 'signup' && !strongPassword(password)) setError(PASSWORD_RULE)
      else if (mode === 'signup') await auth.signUp(email.trim(), password)
      else { await auth.resetPassword(email.trim()); setNote('אם יש חשבון עם המייל הזה, נשלח אליו קישור לאיפוס.') }
    } catch (err) { setError(messageOf(err)) }
    setBusy(false)
  }

  return (
    <Page title={TITLES[mode]} lead="אותו מייל וסיסמה משמשים גם באפליקציה">
      <form onSubmit={submit}>
        <label>מייל<input type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        {mode !== 'reset' && <label>סיסמה<input type="password" dir="ltr" minLength={mode === 'signup' ? 8 : 6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>}
        {mode === 'signup' && <p className="small">{PASSWORD_RULE}</p>}
        {mode === 'signup' && <p className="small">אין חובה חוקית למסור את הפרטים. הם משמשים לפתיחת החשבון ולניהול המנוי, לפי <Link to="/privacy">מדיניות הפרטיות</Link>.</p>}
        {mode === 'signup' && <label className="agree"><input type="checkbox" required /><span>קראתי ואני מאשרת את <Link to="/terms" target="_blank">תנאי השימוש</Link> ואת <Link to="/privacy" target="_blank">מדיניות הפרטיות</Link>.</span></label>}
        {error && <p className="error" role="alert">{error}</p>}
        {note && <p className="note" role="status">{note}</p>}
        <button type="submit" className="btn" disabled={busy}>{busy ? 'רגע…' : mode === 'reset' ? 'שליחת קישור' : TITLES[mode]}</button>
      </form>
      {mode === 'signin' && <>
        <button type="button" className="btn btn-quiet" onClick={() => go('signup')}>אין לי חשבון</button>
        <button type="button" className="link" onClick={() => go('reset')}>שכחתי סיסמה</button>
      </>}
      {mode !== 'signin' && <button type="button" className="link" onClick={() => go('signin')}>יש לי חשבון, לכניסה</button>}
    </Page>
  )
}
