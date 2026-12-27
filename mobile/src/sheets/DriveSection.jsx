import { useEffect, useState } from 'react'
import { Button } from '../ui/controls'
import { backupNow, connectDrive, driveState, enableDrive, forgetDrive, keepBackingUp, prepareDrive, readDriveBackup } from '../lib/drive'
import { restoreBackup } from '../lib/backup'
import { LOCALE, tr } from '../lib/i18n'
import { passwordRule, strongPassword } from '../lib/password'

const FIELD = 'h-12 w-full rounded-sm border-2 border-transparent bg-paper px-3 text-[16px] outline-none focus:border-rose'
const LINK = 'min-h-[44px] text-[14px] font-bold text-rose underline underline-offset-4'
const ERRORS = {
  'bad-password': tr('הסיסמה לא נכונה, או שהקובץ פגום.'),
  'drive-auth': tr('לא התקבלה הרשאה לדרייב.'),
  'no-backup': tr('אין עדיין גיבוי בדרייב.'),
  network: tr('אין חיבור לאינטרנט.'),
}
const when = (iso) => new Date(iso).toLocaleString(LOCALE, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export default function DriveSection() {
  const [view, setView] = useState('loading') // loading | off | on | new | restore | confirm
  const [state, setState] = useState(null)
  const [existing, setExisting] = useState(null)
  const [found, setFound] = useState(null)
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const refresh = async () => {
    const saved = await driveState()
    setState(saved)
    setView(saved ? 'on' : 'off')
  }
  useEffect(() => { refresh(); prepareDrive().catch(() => {}) }, [])

  async function run(action) {
    setBusy(true); setError('')
    try { await action() } catch (e) { setError(ERRORS[e?.code] ?? tr('משהו לא הצליח. נסי שוב.')) }
    setBusy(false)
  }
  const go = (next) => { setPassword(''); setAgain(''); setError(''); setView(next) }

  const connect = () => run(async () => {
    const file = await connectDrive()
    setExisting(file)
    go(file ? 'restore' : 'new')
  })
  const create = (e) => {
    e.preventDefault()
    if (!strongPassword(password)) { setError(passwordRule()); return }
    if (password !== again) { setError(tr('הסיסמאות לא זהות.')); return }
    run(async () => { await enableDrive(password); await refresh() })
  }
  const open = (e) => {
    e.preventDefault()
    run(async () => { setFound(await readDriveBackup(password)); go('confirm') })
  }
  const replace = () => run(async () => {
    await restoreBackup(found.db)
    await keepBackingUp(found.state, found.db)
    window.location.reload()
  })
  const stop = () => run(async () => { await forgetDrive(); await refresh() })

  if (view === 'loading') return null

  return (
    <section className="mb-7 grid gap-2.5">
      <h3 className="sec-h">{tr('גיבוי ל־Google Drive')}</h3>

      {view === 'off' && (
        <>
          <p className="text-[13px] leading-snug text-ink-soft">{tr('גיבוי אוטומטי לדרייב שלך, ושחזור בטלפון חדש. הקובץ מוצפן, ולאפליקציה אין גישה לשאר הקבצים שלך.')}</p>
          <Button disabled={busy} onClick={connect}>{tr('חיבור ל־Google Drive')}</Button>
        </>
      )}

      {view === 'new' && (
        <form onSubmit={create} className="grid gap-2.5">
          <p className="text-[13px] leading-snug text-ink-soft">{tr('בחרי סיסמה לגיבוי. תצטרכי אותה כדי לשחזר, ואם תשכחי אותה אין דרך לפתוח את הגיבוי.')}</p>
          <p className="text-[13px] leading-snug text-ink-soft">{passwordRule()}</p>
          <input type="password" className={FIELD} placeholder={tr('סיסמה לגיבוי')} aria-label={tr('סיסמה לגיבוי')} minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <input type="password" className={FIELD} placeholder={tr('שוב אותה סיסמה')} aria-label={tr('שוב אותה סיסמה')} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
          <Button type="submit" disabled={busy}>{busy ? tr('שומר…') : tr('להפעיל גיבוי')}</Button>
          <button type="button" className={LINK} onClick={refresh}>{tr('ביטול')}</button>
        </form>
      )}

      {view === 'restore' && (
        <form onSubmit={open} className="grid gap-2.5">
          {existing && <p className="text-[15px] font-bold">{tr('נמצא בדרייב גיבוי מ־{0}', when(existing.modified))}</p>}
          <input type="password" className={FIELD} placeholder={tr('הסיסמה של הגיבוי')} aria-label={tr('הסיסמה של הגיבוי')} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <Button type="submit" disabled={busy}>{busy ? tr('בודקת…') : tr('לפתוח את הגיבוי')}</Button>
          {!state && <button type="button" className={LINK} onClick={() => go('new')}>{tr('להתחיל גיבוי חדש במקומו')}</button>}
          <button type="button" className={LINK} onClick={refresh}>{tr('ביטול')}</button>
        </form>
      )}

      {view === 'confirm' && found && (
        <div className="grid gap-2.5 rounded bg-blood/10 p-3.5">
          <p className="text-[14px] leading-snug">{tr('בגיבוי {0} ראיות ו־{1} מחזורים. השחזור יחליף את כל מה שיש עכשיו במכשיר.', found.db.sightings.length, found.db.cycles.length)}</p>
          <Button tone="blood" disabled={busy} onClick={replace}>{tr('להחליף את הנתונים')}</Button>
          <button type="button" className={LINK} onClick={refresh}>{tr('ביטול')}</button>
        </div>
      )}

      {view === 'on' && state && (
        <>
          <p className="text-[15px] font-bold">{tr('גיבוי אוטומטי פועל')}</p>
          <p className="text-[13px] text-ink-soft">{tr('גיבוי אחרון: {0}', when(state.last))}</p>
          <Button disabled={busy} onClick={() => run(async () => { await backupNow(); await refresh() })}>{tr('לגבות עכשיו')}</Button>
          <Button tone="quiet" disabled={busy} onClick={() => { setExisting(null); go('restore') }}>{tr('לשחזר מהדרייב')}</Button>
          <button type="button" className={LINK} disabled={busy} onClick={stop}>{tr('להפסיק את הגיבוי האוטומטי')}</button>
        </>
      )}

      {error && <p className="text-[14px] font-bold text-rose" role="alert">{error}</p>}
    </section>
  )
}
