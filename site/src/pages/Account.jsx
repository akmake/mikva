import { useCallback, useEffect, useState } from 'react'
import { Navigate, useSearchParams, Link } from 'react-router-dom'
import { Page, useSite } from '../App'
import { call, messageOf } from '../api'
import Plans from './Plans'

const day = (iso) => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })

const KIND = { android: 'טלפון אנדרואיד', ios: 'אייפון או אייפד', 'mobile-web': 'דפדפן בטלפון', computer: 'מחשב' }

export default function Account() {
  const { auth, user, config } = useSite()
  const [params] = useSearchParams()
  const wanted = params.get('plan') === 'monthly' ? 'monthly' : 'annual'
  const [status, setStatus] = useState(null)
  const [plan, setPlan] = useState(wanted)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null) // cancel | delete
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [coupon, setCoupon] = useState(null) // null = שדה הקוד סגור
  const [couponError, setCouponError] = useState('')

  const load = useCallback(() => {
    setError('')
    call('/api/subscription').then(setStatus).catch((e) => setError(messageOf(e)))
  }, [])
  useEffect(() => { if (user) load() }, [user, load])

  if (!user) return <Navigate to={`/login${params.get('plan') ? `?plan=${wanted}` : ''}`} replace />

  async function run(action) {
    setBusy(true); setError('')
    try { await action() } catch (e) { setError(messageOf(e)) }
    setBusy(false)
  }

  const pay = (e) => {
    e.preventDefault()
    run(async () => {
      const { url } = await call('/api/checkout', { method: 'POST', body: { plan, fullName, phone } })
      window.location.assign(url)
    })
  }
  const cancel = () => run(async () => {
    await call('/api/cancel', { method: 'POST' })
    setConfirm(null)
    load()
  })

  const offer = status && !(status.active && status.renews)
  const redeem = async (e) => {
    e.preventDefault()
    setBusy(true); setCouponError('')
    try {
      await call('/api/coupon', { method: 'POST', body: { code: coupon } })
      setCoupon(null)
      load()
    } catch (err) { setCouponError(messageOf(err)) }
    setBusy(false)
  }
  const unlink = (id) => run(async () => {
    await call(`/api/subscription/devices/${id}`, { method: 'DELETE' })
    load()
  })

  return (
    <Page title="המנוי שלי" lead={<bdi>{user.email}</bdi>}>
      {params.get('payment') === 'failed' && <p className="error" role="alert">התשלום לא הושלם. לא חויבת, ואפשר לנסות שוב.</p>}
      {!status && !error && <p className="note">בודקים את המנוי…</p>}
      {error && !offer && <p className="error" role="alert">{error}</p>}
      {error && !status && <button type="button" className="btn btn-quiet" onClick={load}>לנסות שוב</button>}

      {status?.active && (
        <section className="state">
          <h2>המנוי פעיל</h2>
          <p>{status.renews ? `יתחדש ב־${day(status.expiresAt)}.` : `בתוקף עד ${day(status.expiresAt)}, ולא יתחדש.`}</p>
          <p className="small">אפשר להיכנס עכשיו לאפליקציה עם אותו מייל וסיסמה.</p>
        </section>
      )}

      {offer && (
        <form onSubmit={pay}>
          <h2>{status.active ? 'לחדש את המנוי' : 'בחירת מנוי'}</h2>
          {status.active && <p className="note">התקופה החדשה תתווסף אחרי {day(status.expiresAt)}.</p>}
          <Plans chosen={plan} onChoose={setPlan} />
          <div className="payer">
            <label>שם מלא<input autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="שם פרטי ושם משפחה" maxLength={60} required /></label>
            <label>טלפון נייד<input type="tel" dir="ltr" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="050-0000000" required /></label>
            <p className="small">השם והטלפון מועברים לחברת הסליקה לביצוע התשלום ולא נשמרים אצלנו. אין חובה חוקית למסור אותם, אך בלעדיהם אי אפשר לשלם. <Link to="/privacy">מדיניות הפרטיות</Link></p>
          </div>
          <label className="agree"><input type="checkbox" required /><span>אני מאשרת את <Link to="/terms" target="_blank">תנאי השימוש</Link>, כולל החידוש האוטומטי ותנאי הביטול.</span></label>
          {config.testPayments && <p className="test">מצב בדיקה: לא נגבה כסף.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn" disabled={busy}>{busy ? 'רגע…' : 'לתשלום'}</button>
          <p className="small">מתחדש אוטומטית עד לביטול. את פרטי הכרטיס מזינים בדף של חברת הסליקה; הם לא נשמרים אצלנו. השם והטלפון מועברים אליה לצורך התשלום.</p>
          <p className="small">כבר משלמת דרך App Store? המנוי הזה לא מוצג כאן, ואין צורך לשלם שוב.</p>
        </form>
      )}

      {status && !status.expiresAt && (
        coupon === null
          ? <button type="button" className="link" onClick={() => setCoupon('')}>יש לי קוד קופון</button>
          : <form className="coupon" onSubmit={redeem}>
              <label>קוד קופון<input dir="ltr" autoCapitalize="characters" value={coupon} onChange={(e) => setCoupon(e.target.value)} maxLength={40} required /></label>
              {couponError && <p className="error" role="alert">{couponError}</p>}
              <button type="submit" className="btn btn-quiet" disabled={busy}>לקבל חודש חינם</button>
              <p className="small">בלי כרטיס אשראי ובלי חיוב. בסוף החודש אפשר להצטרף.</p>
            </form>
      )}

      {status?.renews && (
        confirm === 'cancel'
          ? <div className="confirm">
              <p>לבטל את החידוש? הגישה נשארת עד {day(status.expiresAt)}.</p>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={cancel}>כן, לבטל את החידוש</button>
              <button type="button" className="link" onClick={() => setConfirm(null)}>להשאיר את המנוי</button>
            </div>
          : <button type="button" className="btn btn-quiet" onClick={() => setConfirm('cancel')}>ביטול המנוי</button>
      )}

      {config.webApp && status?.active && <a className="btn btn-quiet" href="/app/">לפתוח את הלוח כאן בדפדפן</a>}

      {status?.devices?.length > 0 && (
        <section className="devices">
          <h2>מכשירים מחוברים</h2>
          <p className="small">{status.devices.length} מתוך {status.maxDevices}. נתוני הלוח נשמרים בכל מכשיר בנפרד.</p>
          <ul>
            {status.devices.map((d) => (
              <li key={d.id}>
                <span><b>{KIND[d.kind] ?? 'מכשיר'}</b><small>נראה לאחרונה ב־{day(d.lastSeenAt)}</small></span>
                <button type="button" className="link danger" disabled={busy} onClick={() => unlink(d.id)}>הסרה</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="account-foot">
        <button type="button" className="link" onClick={() => auth.signOut()}>יציאה מהחשבון</button>
        {confirm === 'delete'
          ? <DeleteForm onCancel={() => setConfirm(null)} />
          : <button type="button" className="link danger" onClick={() => setConfirm('delete')}>מחיקת החשבון</button>}
      </div>
    </Page>
  )
}

// מחיקה: כניסה טרייה, ביטול החיוב ומחיקת הנתונים בשרת, ואז מחיקת החשבון
function DeleteForm({ onCancel }) {
  const { auth } = useSite()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await auth.reauthenticate(password)
      await call('/api/subscription', { method: 'DELETE' })
      await auth.deleteUser()
    } catch (err) { setError(messageOf(err)); setBusy(false) }
  }

  return (
    <form className="confirm" onSubmit={submit}>
      <p><b>המחיקה מבטלת את המנוי ואת החיוב, ואי אפשר לשחזר.</b> מנוי שנרכש דרך Apple או Google מבטלים אצלם. נתוני המחזור שבטלפון לא נמחקים.</p>
      <label>הסיסמה שלך<input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-danger" disabled={busy || !password}>{busy ? 'מוחק…' : 'למחוק את החשבון'}</button>
      <button type="button" className="link" onClick={onCancel}>ביטול</button>
    </form>
  )
}
