// שליחת הצעה או תיקון למערכת. היעד נקבע בזמן הבנייה (mobile/.env):
//   VITE_SUGGEST_URL=https://<השרת>/api/suggestions   — שליחה ישירה לשרת
//   VITE_CONTACT_WHATSAPP=9725XXXXXXXX                — או לוואטסאפ של הצוות
//   VITE_CONTACT_EMAIL=name@example.com               — או לדוא״ל של הצוות
// נשלח רק מה שנכתב בטופס. נתוני המחזור לא יוצאים מהמכשיר.

const env = import.meta.env
export const canPost = Boolean(env.VITE_SUGGEST_URL)
export const canWhatsapp = Boolean(env.VITE_CONTACT_WHATSAPP)

export function suggestionText(s) {
  return [
    `${s.city ? 'הצעה למאגר האפליקציה' : 'פנייה מהאפליקציה'}: ${s.kind}`,
    s.city && `עיר: ${s.city}`,
    s.name && `שם: ${s.name}`,
    s.address && `כתובת: ${s.address}`,
    s.phone && `טלפון: ${s.phone}`,
    s.details && `פרטים: ${s.details}`,
  ].filter(Boolean).join('\n')
}

export const whatsappLink = (s) =>
  `https://wa.me/${env.VITE_CONTACT_WHATSAPP ?? ''}?text=${encodeURIComponent(suggestionText(s))}`

export const mailLink = (s) =>
  `mailto:${env.VITE_CONTACT_EMAIL ?? ''}?subject=${encodeURIComponent(`${s.city ? 'הצעה למאגר' : 'פנייה מהאפליקציה'}: ${s.kind}`)}&body=${encodeURIComponent(suggestionText(s))}`

export async function postSuggestion(s) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(env.VITE_SUGGEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(s),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
  } finally {
    clearTimeout(timer)
  }
}
