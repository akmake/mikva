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
const platform = Capacitor.getPlatform() // ios | android | web
export const inNativeApp = platform !== 'web'
export const storeName = platform === 'ios' ? 'App Store' : 'Google Play'
export const storeManageUrl = platform === 'ios'
  ? 'https://apps.apple.com/account/subscriptions'
  : 'https://play.google.com/store/account/subscriptions?package=com.mikva.app'
export const revenueCatKey = platform === 'ios' ? env.VITE_REVENUECAT_IOS_KEY : env.VITE_REVENUECAT_ANDROID_KEY
export const ENTITLEMENT = env.VITE_REVENUECAT_ENTITLEMENT || 'premium'
export const TERMS_URL = env.VITE_TERMS_URL || ''
export const PRIVACY_URL = env.VITE_PRIVACY_URL || ''
export const SUBSCRIPTION_URL = env.VITE_SUBSCRIPTION_URL || ''

// לבדיקה בדפדפן בזמן פיתוח בלבד ('1' = חנות, 'server' = אתר, 'both' = אייפון); בגרסה שנבנית תמיד false
const mockMode = env.DEV ? localStorage.getItem('mikva.gate.mock') : null
export const mock = ['1', 'server', 'both'].includes(mockMode)

// מאיפה מגיע מצב המנוי:
//   אייפון: החנות (Apple מחייבת שאפשר לקנות בה), ובנוסף השרת, למי ששילמה באתר.
//   אנדרואיד: השרת בלבד אם הוגדר (ואז אין רכישה באפליקציה), אחרת החנות.
//   דפדפן: השרת בלבד.
function pickSource() {
  if (mock) return { 1: 'store', server: 'server', both: 'both' }[mockMode]
  if (platform === 'ios') return SUBSCRIPTION_URL ? 'both' : 'store'
  if (platform === 'android') return SUBSCRIPTION_URL ? 'server' : 'store'
  return 'server'
}
export const source = pickSource()

const configured = Object.values(firebaseConfig).every(Boolean)
  && (source === 'server' ? Boolean(SUBSCRIPTION_URL) : Boolean(revenueCatKey))

export const gateEnabled = mock || configured
