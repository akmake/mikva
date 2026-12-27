// מנוי שנרכש באתר, ומכשירים מחוברים: שואלים את השרת (site/). אין כאן רכישה.
// חוזה (כל הפניות עם Authorization: Bearer <Firebase ID token>, X-Device-Id, X-Device-Kind):
//   GET    VITE_SUBSCRIPTION_URL              ← { active, expiresAt, manageUrl, deviceAllowed, devices }
//   DELETE VITE_SUBSCRIPTION_URL/devices/:id  ← מפנה מקום של מכשיר
//   DELETE VITE_SUBSCRIPTION_URL              ← מבטל חיוב ומוחק נתונים, כשמוחקים חשבון
import { SUBSCRIPTION_URL } from '../config'
import { deviceId, deviceKind } from '../device'

export function createServerSubscription(getToken) {
  async function request(path = '', { method = 'GET', fresh = false } = {}) {
    const res = await fetch(SUBSCRIPTION_URL + path, {
      method,
      headers: {
        Authorization: `Bearer ${await getToken(fresh)}`,
        'X-Device-Id': await deviceId(),
        'X-Device-Kind': deviceKind(),
      },
    })
    // תקלה בשרת אינה "אין מנוי": זורקים, ונכנסים לפי הבדיקה האחרונה
    if (!res.ok) throw new Error(`subscription ${res.status}`)
    return res
  }
  const removeDevice = (id) => request(`/devices/${encodeURIComponent(id)}`, { method: 'DELETE' })

  return {
    async status() {
      const body = await (await request()).json()
      if (typeof body.active !== 'boolean') throw new Error('subscription: bad response')
      return {
        active: body.active,
        expiresAt: body.expiresAt ?? null,
        manageUrl: body.manageUrl ?? null,
        deviceAllowed: body.deviceAllowed !== false,
        devices: body.devices ?? [],
        deviceId: await deviceId(),
      }
    },
    // יציאה מהחשבון מפנה את המקום של המכשיר הזה. בלי רשת יוצאים בכל זאת.
    async forget() {
      try { await removeDevice(await deviceId()) } catch (e) { console.warn('device release failed', e.message) }
    },
    removeDevice,
    async remove() { await request('', { method: 'DELETE', fresh: true }) },
  }
}
