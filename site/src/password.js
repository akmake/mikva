// סיסמה חזקה לחשבון ולגיבוי. בכניסה לא בודקים, כדי לא לנעול סיסמאות קיימות.
export const strongPassword = (p) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p)
export const PASSWORD_RULE = 'סיסמה: לפחות 8 תווים, עם אות גדולה ואות קטנה באנגלית ומספר.'
