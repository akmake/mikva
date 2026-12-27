import { useState } from 'react'
import { api } from '../lib/api'
import { daysBetween, todayHebrew } from '../lib/hebrewCalendar'
import { Button } from '../ui/controls'
import { tr, DIR } from '../lib/i18n'

// מוקפץ כשעברו pregnancyPromptDays מהראייה האחרונה ללא ראייה חדשה. "כן" → מסמן
// הריון עם pregnancyStart = תאריך הראייה האחרונה; "לא" → מושתק לנידה הזו.
export default function PregnancyPrompt({ cycle, onRefresh, onClose }) {
  const [loading, setLoading] = useState(false)
  const onset = cycle?.latestSighting
  const days = onset ? daysBetween(onset.hebrewDate, todayHebrew()) : 0

  async function answer(pregnant) {
    setLoading(true)
    try {
      if (pregnant) await api.updateSettings({ isPregnant: true, pregnancyStart: onset.gregorianDatetime })
      else await api.updateSettings({ pregnancyPromptSnoozedFor: String(onset._id) })
      await onRefresh()
      onClose()
    } catch (e) { alert(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-5" dir={DIR}>
      <div className="absolute inset-0 bg-ink/60" />
      <div className="relative w-full max-w-sm rounded-lg bg-paper-raised p-6">
        <h2 className="font-serif text-[34px] leading-tight">{tr("האם את בהריון?")}</h2>
        <p className="mb-6 mt-3 text-[15px] leading-relaxed text-ink-soft">
          {tr("עברו") + " "}<span className="tabular font-semibold text-ink">{days}</span>{" " + tr("ימים מהראייה האחרונה ללא ראייה חדשה. אם את בהריון, לאחר שלושה חודשים נפסיק להציג חששות ווסת (מצב מסולקת דמים).")}
        </p>
        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <Button tone="quiet" size="md" disabled={loading} onClick={() => answer(false)}>{tr("לא")}</Button>
          <Button tone="ink" size="md" disabled={loading} onClick={() => answer(true)}>{loading ? '…' : tr("כן, אני בהריון")}</Button>
        </div>
      </div>
    </div>
  )
}
