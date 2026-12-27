import { useState } from 'react'
import { Sheet, Button } from '../ui/controls'
import { openBackup, restoreBackup, saveBackup } from '../lib/backup'
import { driveAvailable } from '../lib/drive'
import DriveSection from './DriveSection'
import { passwordRule, strongPassword } from '../lib/password'
import { tr } from '../lib/i18n'

const FIELD = 'h-12 w-full rounded-sm border-2 border-transparent bg-paper px-3 text-[16px] outline-none focus:border-rose'
const ERRORS = { 'bad-file': tr("זה לא קובץ גיבוי של האפליקציה."), 'bad-password': tr("הסיסמה לא נכונה, או שהקובץ פגום.") }

export default function BackupSheet({ onClose }) {
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [saved, setSaved] = useState('')
  const [file, setFile] = useState(null)
  const [openWith, setOpenWith] = useState('')
  const [found, setFound] = useState(null) // הנתונים שבקובץ, לפני שמחליפים
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setBusy(true); setError(''); setSaved('')
    try { await action() } catch (e) {
      if (!/cancel/i.test(e?.message ?? '')) setError(ERRORS[e?.code] ?? tr("משהו לא הצליח. נסי שוב."))
    }
    setBusy(false)
  }

  const save = (e) => {
    e.preventDefault()
    if (!strongPassword(password)) { setError(passwordRule()); return }
    if (password !== again) { setError(tr("הסיסמאות לא זהות.")); return }
    run(async () => { await saveBackup(password); setSaved(tr("הגיבוי מוכן. ודאי שהוא נשמר במקום שתמצאי.")); setPassword(''); setAgain('') })
  }
  const open = (e) => {
    e.preventDefault()
    run(async () => { setFound(await openBackup(await file.text(), openWith)) })
  }
  const replace = () => run(async () => { await restoreBackup(found); window.location.reload() })

  return (
    <Sheet title={tr("גיבוי ושחזור")} onClose={onClose}>
      {driveAvailable && <DriveSection />}
      <form onSubmit={save} className="mb-6 grid gap-2.5">
        <h3 className="sec-h">{tr("שמירת גיבוי")}</h3>
        <p className="text-[13px] leading-snug text-ink-soft">{tr("כל הנתונים נשמרים בקובץ נעול בסיסמה שתבחרי. בלי הסיסמה אי אפשר לשחזר, גם לנו אין אותה.")}</p>
        <p className="text-[13px] leading-snug text-ink-soft">{passwordRule()}</p>
        <input type="password" className={FIELD} placeholder={tr("סיסמה לגיבוי")} aria-label={tr("סיסמה לגיבוי")} minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <input type="password" className={FIELD} placeholder={tr("שוב אותה סיסמה")} aria-label={tr("שוב אותה סיסמה")} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
        <Button type="submit" disabled={busy}>{tr("לשמור גיבוי")}</Button>
        {saved && <p className="text-[14px] font-medium" role="status">{saved}</p>}
      </form>

      <form onSubmit={open} className="grid gap-2.5">
        <h3 className="sec-h">{tr("שחזור מגיבוי")}</h3>
        <label className="grid gap-1 text-[13px] font-medium">{tr("קובץ הגיבוי")}
          <input type="file" onChange={(e) => { setFile(e.target.files[0] ?? null); setFound(null) }} className="text-[14px]" />
        </label>
        <input type="password" className={FIELD} placeholder={tr("הסיסמה של הגיבוי")} aria-label={tr("הסיסמה של הגיבוי")} value={openWith} onChange={(e) => setOpenWith(e.target.value)} required />
        {!found && <Button type="submit" tone="quiet" disabled={busy || !file}>{tr("לפתוח את הגיבוי")}</Button>}
      </form>

      {found && (
        <div className="mt-3 grid gap-2.5 rounded bg-blood/10 p-3.5">
          <p className="text-[14px] leading-snug">{tr("בקובץ") + " "}{found.sightings.length}{" " + tr("ראיות ו־")}{found.cycles.length}{" " + tr("מחזורים. השחזור") + " "}<b>{tr("יחליף")}</b>{" " + tr("את כל מה שיש עכשיו במכשיר.")}</p>
          <Button tone="blood" disabled={busy} onClick={replace}>{tr("להחליף את הנתונים")}</Button>
        </div>
      )}
      {error && <p className="mt-3 text-[14px] font-bold text-rose" role="alert">{error}</p>}
    </Sheet>
  )
}
