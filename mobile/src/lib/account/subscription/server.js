// מנוי שנרכש מחוץ לאפליקציה: שואלים שרת שמתעדכן מהתשלום באתר. אין כאן רכישה.
// חוזה: GET VITE_SUBSCRIPTION_URL עם Authorization: Bearer <Firebase ID token>
//        תשובה: { "active": true, "expiresAt": "2027-01-31T00:00:00Z", "manageUrl": "https://…" }
import { SUBSCRIPTION_URL } from '../config'

export function createServerSubscription(getToken) {
  return {
    async status() {
      const res = await fetch(SUBSCRIPTION_URL, { headers: { Authorization: `Bearer ${await getToken()}` } })
      // תקלה בשרת אינה "אין מנוי": זורקים, ונכנסים לפי הבדיקה האחרונה
      if (!res.ok) throw new Error(`subscription ${res.status}`)
      const body = await res.json()
      if (typeof body.active !== 'boolean') throw new Error('subscription: bad response')
      return { active: body.active, expiresAt: body.expiresAt ?? null, manageUrl: body.manageUrl ?? null }
    },
    async forget() {},
  }
}
