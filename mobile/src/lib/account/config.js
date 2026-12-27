// שער הכניסה (חשבון + מנוי) נדלק רק כשכל המפתחות הוגדרו ב־mobile/.env.
// אלה מפתחות ציבוריים של לקוח; מפתח סודי לא נכנס לאפליקציה לעולם.
import { Capacitor } from '@capacitor/core'

const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
export const revenueCatKey = env.VITE_REVENUECAT_ANDROID_KEY
export const ENTITLEMENT = env.VITE_REVENUECAT_ENTITLEMENT || 'premium'
export const TERMS_URL = env.VITE_TERMS_URL || ''
export const PRIVACY_URL = env.VITE_PRIVACY_URL || ''
export const PACKAGE_ID = 'com.mikva.app'
export const SUBSCRIPTION_URL = env.VITE_SUBSCRIPTION_URL || ''

// לבדיקה בדפדפן בזמן פיתוח בלבד ('1' = חנות, 'server' = תשלום באתר); בגרסה שנבנית תמיד false
const mockMode = env.DEV ? localStorage.getItem('mikva.gate.mock') : null
export const mock = mockMode === '1' || mockMode === 'server'

// מאיפה מגיע מצב המנוי: שרת (תשלום באתר) אם הוגדר, אחרת החנות
export const source = mockMode === 'server' || (!mock && SUBSCRIPTION_URL) ? 'server' : 'store'
export const inAndroidApp = Capacitor.getPlatform() === 'android'

const configured = Object.values(firebaseConfig).every(Boolean) && Boolean(source === 'server' ? SUBSCRIPTION_URL : revenueCatKey)

// כשהמנוי מהחנות, באתר אין איך לקנות ולכן השער פועל באנדרואיד בלבד. כשהוא מהשרת, גם באתר.
export const gateEnabled = mock || (configured && (inAndroidApp || source === 'server'))
