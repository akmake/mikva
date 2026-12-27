import { useEffect, useRef } from 'react'
import { useApp } from '../AppState'
import { api } from '../lib/api'
import { isNative } from '../lib/nativeReminders'
import { reminderPrefs } from '../lib/reminderPlan'
import { evaluateCleanDays } from '../lib/cleanDaysEngine'
import { buildWatchState, watchAction } from '../lib/watchState'
import { Watch } from '../lib/watchBridge'

const JERUSALEM = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }
const parse = (text) => { try { return JSON.parse(text) } catch { return null } }

// שולח לשעון את המצב בכל שינוי, וקולט בדיקות וראיות שנרשמו בו (גם כאלה שחיכו עד שהאפליקציה נפתחה)
export default function WatchRunner() {
  const app = useApp()
  const latest = useRef(app)
  latest.current = app
  const { dataLoaded, cycle, cleanState, vesetConcerns, location, abroad } = app

  useEffect(() => {
    if (!isNative || !dataLoaded) return
    const send = () => Watch.send({
      json: JSON.stringify(buildWatchState({
        cycle, cleanState, vesetConcerns, location: { ...(location ?? JERUSALEM), abroad },
        now: new Date(), prefs: reminderPrefs(cycle?.reminders),
      })),
    }).catch((e) => console.warn('watch', e?.message ?? e))
    send()
    const onShow = () => { if (document.visibilityState === 'visible') send() }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [dataLoaded, cycle, cleanState, vesetConcerns, location, abroad])

  useEffect(() => {
    if (!isNative || !dataLoaded) return
    let queue = Promise.resolve()
    const pull = () => {
      queue = queue.then(async () => {
        const { items = [] } = await Watch.pending()
        if (!items.length) return
        // לפי סדר הזמן, וכל אירוע מול המצב שאחרי הקודם (ראייה עוצרת ספירה)
        const events = items.map((i) => parse(i.json)).filter(Boolean).sort((a, b) => a.at - b.at)
        let changed = false
        for (const event of events) {
          const [current, sightings] = await Promise.all([api.getCycle(), api.getSightings()])
          const action = watchAction(current, evaluateCleanDays(current?.cleanDays ?? []), sightings, event)
          if (action?.sighting) await api.recordSighting(action.sighting)
          else if (action?.bedika) await api.recordBedika(action.bedika)
          else continue
          changed = true
        }
        await Watch.done({ uris: items.map((i) => i.uri) })
        if (changed) await latest.current.refresh()
      }).catch((e) => console.warn('watch', e?.message ?? e))
    }
    pull()
    const onShow = () => { if (document.visibilityState === 'visible') pull() }
    document.addEventListener('visibilitychange', onShow)
    const listener = Watch.addListener('checks', pull)
    return () => {
      document.removeEventListener('visibilitychange', onShow)
      Promise.resolve(listener).then((l) => l?.remove()).catch(() => {})
    }
  }, [dataLoaded])

  return null
}
