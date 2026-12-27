// מי נכנס לאפליקציה. מנויה בלי רשת לא ננעלת בחוץ: סומכים על הבדיקה האחרונה
// שהצליחה, עוד 30 יום אחרי סוף התקופה (חידוש שקרה בזמן שלא הייתה קליטה).
export const OFFLINE_GRACE = 30 * 24 * 3600 * 1000

export function cachedAccess(cache, uid, now = Date.now()) {
  if (!cache?.active || (uid && cache.uid !== uid)) return false
  const until = cache.expiresAt ? Date.parse(cache.expiresAt) : cache.verifiedAt
  return now < until + OFFLINE_GRACE
}

// info — תשובת החנות (או null אם הבדיקה נכשלה)
export function decideAccess({ info, online, cache, uid, now = Date.now() }) {
  if (info?.deviceAllowed === false) return false // יותר משני מכשירים
  if (info?.active) return true
  if (!info || !online) return cachedAccess(cache, uid, now)
  return false
}
