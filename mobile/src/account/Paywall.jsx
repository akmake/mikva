import { useCallback, useEffect, useState } from 'react'
import { useAccount } from './AccountGate'
import { storeName } from '../lib/account/config'
import { DeleteAccount, LegalLinks, messageOf } from './shared'
import { Moon, Stars } from '../ui/Sky'
import Waterline from '../ui/Waterline'
import { tr, DIR } from '../lib/i18n'

export default function Paywall() {
  const account = useAccount()
  const [plans, setPlans] = useState(null)
  const [chosen, setChosen] = useState('annual')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(() => {
    setError('')
    account.plans()
      .then((p) => {
        setPlans(p)
        if (!p.annual) setChosen('monthly')
        if (!p.annual && !p.monthly) setError(tr("המנויים עדיין לא זמינים בחנות."))
      })
      .catch((e) => setError(messageOf(e)))
  }, [])

  useEffect(() => { if (account.canPurchase) load() }, [load, account.canPurchase])

  async function run(action, empty) {
    setBusy(true)
    setError('')
    setNote('')
    try {
      const result = await action()
      if (empty && !result?.active) setNote(empty)
    } catch (e) {
      setError(messageOf(e))
    }
    setBusy(false)
  }

  const { monthly, annual } = plans ?? {}
  // החיסכון בשנתי מחושב מהמחירים שבחנות
  const saving = monthly && annual ? Math.round((1 - annual.amount / (monthly.amount * 12)) * 100) : 0
  const selected = plans?.[chosen]

  const footer = (
    <>
      <div className="ac-foot">
        <p>{tr("מחובר:") + " "}<bdi>{account.email}</bdi></p>
        <button type="button" className="ac-link" onClick={account.signOut}>{tr("יציאה מהחשבון")}</button>
        <DeleteAccount />
      </div>
      <LegalLinks />
    </>
  )

  // מנוי שנרכש מחוץ לאפליקציה: בלי מחירים, בלי כפתור רכישה ובלי הפניה לאתר
  if (!account.canPurchase) {
    return (
      <div className="ac" dir={DIR}>
        <header className="ac-sky">
          <Stars />
          <Moon date={new Date()} size={56} />
          <h1>{tr("נדרש מנוי")}</h1>
          <p>{tr("הכניסה לאפליקציה למנויות בלבד")}</p>
          <Waterline />
        </header>
        <main className="ac-body">
          <p className="ac-note" role="status">
            {account.info ? tr("לחשבון הזה אין כרגע מנוי פעיל.") : tr("לא הצלחנו לבדוק את המנוי. בדקי את החיבור לאינטרנט.")}
          </p>
          <button type="button" className="ac-btn" disabled={busy} onClick={() => run(account.recheck)}>
            {busy ? tr("בודקת…") : tr("לבדוק שוב")}
          </button>
          {footer}
        </main>
      </div>
    )
  }

  return (
    <div className="ac" dir={DIR}>
      <header className="ac-sky">
        <Stars />
        <Moon date={new Date()} size={56} />
        <h1>{tr("מנוי לאפליקציה")}</h1>
        <p>{tr("לוח עברי, ימי פרישה, שבעה נקיים, תזכורות ומקוואות")}</p>
        <Waterline />
      </header>

      <main className="ac-body">
        {!plans && !error && <p className="ac-note">{tr("טוען מחירים…")}</p>}

        <div className="ac-plans" role="radiogroup" aria-label={tr("בחירת מנוי")}>
          {[['annual', tr("מנוי שנתי"), tr("לשנה"), annual], ['monthly', tr("מנוי חודשי"), tr("לחודש"), monthly]].map(([key, title, per, plan]) => plan && (
            <button key={key} type="button" role="radio" aria-checked={chosen === key} onClick={() => setChosen(key)}>
              <span>{title}{key === 'annual' && saving > 0 && <em>{tr("חיסכון") + " "}{saving}%</em>}</span>
              <b><bdi>{plan.price}</bdi> <small>{per}</small></b>
            </button>
          ))}
        </div>

        {error && <p className="ac-error" role="alert">{error}</p>}
        {note && <p className="ac-note" role="status">{note}</p>}

        {selected ? (
          <button type="button" className="ac-btn" disabled={busy} onClick={() => run(() => account.purchase(selected))}>
            {busy ? tr("רגע…") : tr("להצטרפות")}
          </button>
        ) : (
          error && <button type="button" className="ac-btn" onClick={load}>{tr("לנסות שוב")}</button>
        )}

        <p className="ac-small">
          {tr("התשלום דרך") + " "}{storeName}{tr(". המנוי מתחדש אוטומטית בסוף כל תקופה עד לביטול. אפשר לבטל בכל עת ב־")}{storeName}{tr(", והגישה נשארת עד סוף התקופה ששולמה.")}
        </p>

        <button type="button" className="ac-btn ac-btn-quiet" disabled={busy} onClick={() => run(account.restore, tr("לא נמצא מנוי פעיל לשחזור."))}>{tr("שחזור רכישות")}</button>

        {footer}
      </main>
    </div>
  )
}
