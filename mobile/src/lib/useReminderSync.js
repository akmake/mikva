import { useEffect } from 'react'
import { syncNative } from './nativeReminders'
import { reminderPrefs } from './reminderPlan'

const JERUSALEM = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }

// מתזמן מחדש את ההתראות והווידג׳ט בכל שינוי בנתונים, ובכל חזרה לאפליקציה
export function useReminderSync(engine, location, abroad) {
  const { dataLoaded, cycle, cleanState, vesetConcerns } = engine
  useEffect(() => {
    if (!dataLoaded) return
    const sync = () => syncNative({
      // כמו במנוע: latestSighting הוא הדם הראשון של הנידה
      // עד שהמיקום מגיע (או אם לא אושר) — ירושלים, כמו בשאר המסכים. כשיגיע, נתזמן מחדש.
      cycle, cleanState, vesetConcerns, location: { ...(location ?? JERUSALEM), abroad },
      now: new Date(), prefs: reminderPrefs(cycle?.reminders),
    })
    sync()
    const onShow = () => { if (document.visibilityState === 'visible') sync() }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [dataLoaded, cycle, cleanState, vesetConcerns, location, abroad])
}
