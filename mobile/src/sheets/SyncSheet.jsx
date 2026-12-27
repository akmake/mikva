import { useEffect, useState } from 'react'
import { Sheet, Button } from '../ui/controls'
import { useAccount } from '../account/AccountGate'
import { useApp } from '../AppState'
import { appSync } from '../lib/sync'
import { tr } from '../lib/i18n'

const FIELD = 'h-12 w-full rounded-sm border-2 border-transparent bg-paper px-3 text-[16px] outline-none focus:border-rose'
const LINK = 'min-h-[44px] text-[14px] font-bold text-rose underline underline-offset-4'
const ERRORS = {
  'bad-password': tr('הסיסמה לא פותחת את הנתונים שבשרת. אם החלפת סיסמה, אפשר להתחיל סנכרון מחדש.'),
  'auth/invalid-credential': tr('הסיסמה לא נכונה.'),
  'auth/wrong-password': tr('הסיסמה לא נכונה.'),
}

export default function SyncSheet({ onClose }) {
  const account = useAccount()
  const app = useApp()
  const sync = () => appSync(account.user.uid, account.getToken)
  const [view, setView] = useState('loading') // loading | off | password | choose | on
  const [remote, setRemote] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    const result = await sync().once()
    if (result === 'changed') await app.refresh()
    if (result === 'off' || result === 'gone') {
      setRemote(Boolean((await sync().peek()).blob))
      setView('off')
    } else setView('on')
  }

  async function run(action) {
    setBusy(true); setError('')
    try { await action() } catch (e) { setError(ERRORS[e?.code] ?? tr('אין חיבור לשרת. נסי שוב.')) }
    setBusy(false)
  }

  useEffect(() => { if (account.user) run(refresh) }, [account.user?.uid])

  async function turnOn(keep) {
    await account.verifyPassword(password)
    if (remote) {
      if (await sync().join(password, keep) === 'choose') { setView('choose'); return }
    } else await sync().start(password)
    setPassword('')
    await app.refresh()
    setView('on')
  }

  const startOver = () => run(async () => {
    await account.verifyPassword(password)
    await sync().start(password)
    setPassword('')
    setView('on')
  })
  const stop = (both) => run(async () => {
    if (both) await sync().stopForBoth(); else await sync().stop()
    await refresh()
  })

  return (
    <Sheet title={tr('סנכרון בין המכשירים')} onClose={onClose}>
      <div className="grid gap-3">
        {view === 'loading' && !error && <p className="text-[14px] text-ink-soft">{tr('רגע…')}</p>}

        {view === 'off' && (
          <>
            <p className="text-[14px] leading-snug text-ink-soft">{tr('שני המכשירים של החשבון יראו את אותם תאריכים ורשומות, ושינוי באחד מופיע בשני תוך שניות. הנתונים עוברים דרך השרת כשהם מוצפנים, ואנחנו לא יכולים לקרוא אותם.')}</p>
            {remote && <p className="text-[15px] font-bold">{tr('הסנכרון כבר הופעל במכשיר השני.')}</p>}
            <form className="grid gap-2.5" onSubmit={(e) => { e.preventDefault(); run(() => turnOn()) }}>
              <input type="password" className={FIELD} placeholder={tr('סיסמת החשבון')} aria-label={tr('סיסמת החשבון')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <Button type="submit" disabled={busy}>{busy ? tr('רגע…') : remote ? tr('להצטרף לסנכרון') : tr('להפעיל סנכרון')}</Button>
              {remote && error && <button type="button" className={LINK} onClick={startOver}>{tr('להתחיל מחדש עם הנתונים שבמכשיר הזה')}</button>}
            </form>
          </>
        )}

        {view === 'choose' && (
          <>
            <p className="text-[15px] leading-snug">{tr('יש רשומות גם כאן וגם במכשיר השני. אילו להשאיר? האחרות יימחקו.')}</p>
            <Button disabled={busy} onClick={() => run(() => turnOn('theirs'))}>{tr('את אלה שבמכשיר השני')}</Button>
            <Button tone="quiet" disabled={busy} onClick={() => run(() => turnOn('mine'))}>{tr('את אלה שבמכשיר הזה')}</Button>
          </>
        )}

        {view === 'on' && (
          <>
            <p className="text-[16px] font-bold">{tr('הסנכרון פועל')}</p>
            <p className="text-[14px] leading-snug text-ink-soft">{tr('במכשיר השני: להיכנס לאותו חשבון, ולהפעיל את הסנכרון באותו מסך. התזכורות נשארות לכל מכשיר בנפרד.')}</p>
            <Button tone="quiet" disabled={busy} onClick={() => stop(false)}>{tr('להפסיק במכשיר הזה')}</Button>
            <button type="button" className={LINK} disabled={busy} onClick={() => stop(true)}>{tr('להפסיק בשני המכשירים ולמחוק מהשרת')}</button>
          </>
        )}

        {error && <p className="text-[14px] font-bold text-rose" role="alert">{error}</p>}
      </div>
    </Sheet>
  )
}
