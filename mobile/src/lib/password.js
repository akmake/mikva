import { tr } from './i18n.js'

// סיסמה חזקה לחשבון ולגיבוי. בכניסה לא בודקים, כדי לא לנעול סיסמאות קיימות.
export const strongPassword = (p) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p)
export const passwordRule = () => tr('לפחות 8 תווים, עם אות גדולה ואות קטנה באנגלית ומספר.')
