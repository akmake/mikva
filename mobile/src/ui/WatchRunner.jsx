import { useEffect, useRef } from 'react'
import { useApp } from '../AppState'
import { api } from '../lib/api'
import { isNative } from '../lib/nativeReminders'
import { reminderPrefs } from '../lib/reminderPlan'
import { acceptWatchChecks, buildWatchState } from '../lib/watchState'
import { Watch } from '../lib/watchBridge'

const JERUSALEM = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }
const parse = (text) => { try { return JSON.parse(text) } catch { return null } }

// שולח לשעון את המצב בכל שינוי, וקולט בדיקות שסומנו בו (גם כאלה שחיכו עד שהאפליקציה נפתחה)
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
        const { cycle: current, cleanState: clean, refresh } = latest.current
        const accepted = acceptWatchChecks(current, clean, items.map((i) => parse(i.json)).filter(Boolean))
        for (const check of accepted) await api.recordBedika(check)
        await Watch.done({ uris: items.map((i) => i.uri) })
        if (accepted.length) await refresh()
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
