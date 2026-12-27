// תיקון ומחיקה: ראייה או ״נמצא דם״ שנרשמו בטעות, ואיפוס כל הנתונים.
import { useState } from 'react'
import { Sheet, Button, SectionHead } from '../ui/controls'
import { useApp } from '../AppState'
import { api } from '../lib/api'
import { ONAH_HE } from '../lib/hebrewCalendar'
import { dayLabel, monthLabel, toHebrewYear } from '../lib/hebrewText'
import { SOURCE_LABEL } from '../lib/veset/sourceTypes'
import { forgetDrive } from '../lib/drive'
import { forgetSync } from '../lib/sync'
import { tr } from '../lib/i18n'

const dateText = (hd) => `${dayLabel(hd.day)} ${monthLabel(hd.year, hd.month)} ${toHebrewYear(hd.year)}`
const SMALL = 'min-h-[40px] rounded-sm px-3 text-[13px] font-bold'

function Row({ title, sub, onDelete, busy }) {
  const [sure, setSure] = useState(false)
  return (
    <div className="flex items-center gap-2 rounded-sm bg-paper px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{title}</p>
        <p className="text-[12px] text-ink-soft">{sub}</p>
      </div>
      {sure ? (
        <>
          <button type="button" className={`${SMALL} bg-blood text-paper-bright`} disabled={busy} onClick={onDelete}>{tr("כן, למחוק")}</button>
          <button type="button" className={`${SMALL} text-ink-soft`} onClick={() => setSure(false)}>{tr("ביטול")}</button>
        </>
      ) : (
        <button type="button" className={`${SMALL} text-rose`} onClick={() => setSure(true)}>{tr("מחיקה")}</button>
      )}
    </div>
  )
}

export default function FixSheet({ onClose }) {
  const { sightings, cycle, refresh } = useApp()
  const [busy, setBusy] = useState(false)
  const [reset, setReset] = useState(false)

  const blood = (cycle?.cleanDays ?? []).flatMap((d) => ['morning', 'evening']
    .filter((type) => d[`${type}Check`] === 'stain')
    .map((type) => ({ ...d, type })))

  async function run(action) {
    setBusy(true)
    try { await action(); await refresh() } catch (e) { alert(e.message) }
    setBusy(false)
  }

  // רק במכשיר הזה: קודם מנתקים גיבוי וסנכרון, כדי שהאיפוס לא ימחק גם אותם
  async function resetAll() {
    setBusy(true)
    await forgetDrive()
    await forgetSync()
    await api.clearAllData()
    window.location.reload()
  }

  return (
    <Sheet title={tr("תיקון ומחיקה")} onClose={onClose}>
      <div className="grid gap-2.5">
        <SectionHead>{tr("ראיות שנרשמו")}</SectionHead>
        {!sightings.length && <p className="text-[14px] text-ink-mute">{tr("אין ראיות רשומות.")}</p>}
        {sightings.map((s) => (
          <Row key={s._id} busy={busy} title={dateText(s.hebrewDate)}
            sub={[ONAH_HE[s.onah], SOURCE_LABEL[s.sourceType]].filter(Boolean).join(' · ')}
            onDelete={() => run(() => api.deleteSighting(s._id))} />
        ))}
        {sightings.length > 0 && <p className="text-[12px] text-ink-mute">{tr("מחיקה מתקנת גם את הספירה והחישובים. אם הסנכרון פועל, היא תופיע גם במכשיר השני.")}</p>}

        {blood.length > 0 && <SectionHead>{tr("בדיקות שנרשם בהן דם")}</SectionHead>}
        {blood.map((d) => (
          <Row key={`${d.dayNumber}-${d.type}`} busy={busy} title={dateText(d.hebrewDate)}
            sub={tr("יום {0} מתוך 7", d.dayNumber)}
            onDelete={() => run(() => api.clearBedika({ cycleId: cycle._id, dayNumber: d.dayNumber, type: d.type }))} />
        ))}

        <div className="mt-4 border-t border-rule pt-4">
          <SectionHead>{tr("איפוס כל הנתונים")}</SectionHead>
          <p className="my-2 text-[13px] leading-snug text-ink-soft">{tr("מוחק מהמכשיר הזה את כל הרשומות וההגדרות, ומנתק את הגיבוי והסנכרון. מה שבמכשיר השני ובגיבוי נשאר. קוד הנעילה והחשבון נשארים.")}</p>
          {reset ? (
            <div className="grid gap-2">
              <Button tone="blood" disabled={busy} onClick={resetAll}>{tr("כן, למחוק הכול. אי אפשר לבטל")}</Button>
              <Button tone="quiet" onClick={() => setReset(false)}>{tr("ביטול")}</Button>
            </div>
          ) : (
            <Button tone="quiet" onClick={() => setReset(true)}>{tr("איפוס כל הנתונים")}</Button>
          )}
        </div>
      </div>
    </Sheet>
  )
}
