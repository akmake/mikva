// מזהה אקראי של ההתקנה הזו, כדי לספור מכשירים מחוברים (עד שניים לחשבון).
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { tr } from '../i18n.js'

const KEY = 'mikva.device.v1'

export const DEVICE_KINDS = { android: tr("טלפון אנדרואיד"), ios: tr("אייפון או אייפד"), 'mobile-web': tr("דפדפן בטלפון"), computer: tr("מחשב") }

export function deviceKind() {
  const platform = Capacitor.getPlatform()
  if (platform !== 'web') return platform
  return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'mobile-web' : 'computer'
}

let pending // הבטחה אחת, כדי ששתי בדיקות במקביל לא ייצרו שני מזהים
export const deviceId = () => (pending ??= (async () => {
  const saved = (await Preferences.get({ key: KEY })).value
  if (saved) return saved
  const value = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  await Preferences.set({ key: KEY, value })
  return value
})())
