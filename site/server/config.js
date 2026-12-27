import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) })
const env = process.env
const port = Number(env.PORT) || 3200

const firebase = {
  apiKey: env.FIREBASE_API_KEY || '',
  authDomain: env.FIREBASE_AUTH_DOMAIN || '',
  projectId: env.FIREBASE_PROJECT_ID || '',
  appId: env.FIREBASE_APP_ID || '',
}
const production = env.NODE_ENV === 'production'

export const config = {
  port,
  production,
  siteUrl: (env.SITE_URL || `http://localhost:${port}`).replace(/\/$/, ''),
  firebase,
  devAuth: !production && !firebase.projectId, // חשבונות מדומים, בפיתוח בלבד
  mongoUri: env.MONGODB_URI || '',
  provider: env.PAYMENT_PROVIDER || 'fake',
  appOrigins: (env.APP_ORIGINS || 'https://localhost,capacitor://localhost').split(',').map((s) => s.trim()).filter(Boolean),
  contactEmail: env.CONTACT_EMAIL || '',
  coupons: parseCoupons(env.COUPONS),
  webAppDir: env.WEB_APP_DIR ? fileURLToPath(new URL(env.WEB_APP_DIR, new URL('../', import.meta.url))) : '',
}

// COUPONS=KALLA:50,HADRACHA:200  (קוד : כמה נשים יכולות להשתמש בו)
export function parseCoupons(text) {
  return new Map(String(text ?? '').split(',')
    .map((part) => part.trim().split(':'))
    .filter(([code, uses]) => code && Number(uses) > 0)
    .map(([code, uses]) => [code.toUpperCase(), Number(uses)]))
}

// ב־production לא עולים עם חשבונות מדומים, תשלום מדומה או שמירה בקובץ
export function productionProblems(c) {
  if (!c.production) return []
  return [
    Object.values(c.firebase).some((v) => !v) && 'חסרים ערכי Firebase',
    !c.mongoUri && 'חסר MONGODB_URI',
    !c.siteUrl.startsWith('https://') && 'SITE_URL חייב להיות https',
    c.provider === 'fake' && 'ספק התשלום המדומה אסור ב־production',
  ].filter(Boolean)
}
