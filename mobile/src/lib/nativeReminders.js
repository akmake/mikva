// ── הגשר לטלפון: התראות מקומיות וווידג׳ט ────────────────────────────────────
// בדפדפן אין לזה משמעות, ולכן הכול נעשה רק באפליקציה המותקנת.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Preferences } from '@capacitor/preferences'
import { planNotifications, buildWidgetSnapshot } from './reminderPlan'
import { tr } from './i18n.js'

export const isNative = Capacitor.isNativePlatform()
const Widget = registerPlugin('MikvaWidget')

const CHANNEL = 'reminders'
const WIDGET_KEY = 'mikva.widget.v1'

export async function requestNotificationPermission() {
  if (!isNative) return true
  let { display } = await LocalNotifications.checkPermissions()
  if (display !== 'granted') ({ display } = await LocalNotifications.requestPermissions())
  return display === 'granted'
}

// תור אחד: סנכרון חדש לא מתחיל לפני שהקודם סיים
let queue = Promise.resolve()

export function syncNative(input) {
  if (!isNative) return queue
  queue = queue.then(() => run(input)).catch((e) => console.error('reminders', e))
  return queue
}

async function run(input) {
  await Preferences.set({ key: WIDGET_KEY, value: JSON.stringify(buildWidgetSnapshot(input)) })
  await Widget.refresh()

  // מבטלים רק את מה שכבר לא בתכנית (מזהה קיים נדרס בתזמון), כדי שלא יהיה רגע בלי תזכורות
  const list = planNotifications(input)
  const keep = new Set(list.map((n) => n.id))
  const stale = (await LocalNotifications.getPending()).notifications.filter((n) => !keep.has(Number(n.id)))
  if (stale.length) await LocalNotifications.cancel({ notifications: stale.map(({ id }) => ({ id })) })
  if (!list.length) return
  await LocalNotifications.createChannel({
    id: CHANNEL, name: tr("תזכורות"), description: tr("בדיקות, הפסק טהרה וטבילה"),
    importance: 4, visibility: 0, // במסך נעול התוכן מוסתר לפי הגדרות הטלפון
  })
  await LocalNotifications.schedule({
    notifications: list.map((n) => ({
      id: n.id, title: n.title, body: n.body, channelId: CHANNEL,
      schedule: { at: n.at, allowWhileIdle: true },
    })),
  })
}

export async function pinWidget() {
  return (await Widget.pin()).supported
}
