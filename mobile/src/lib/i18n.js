// שתי שפות: עברית (המקור, כתובה בקוד) ואנגלית (מילון). החלפת שפה טוענת מחדש,
// כי חלק מהרשימות בקוד נבנות פעם אחת בעלייה.
import en from './i18n.en.json' with { type: 'json' }

const KEY = 'mikva.lang'
const stored = () => {
  try { return localStorage.getItem(KEY) } catch { return null }
}

export const isEn = stored() === 'en'
export const DIR = isEn ? 'ltr' : 'rtl'
export const LOCALE = isEn ? 'en-GB' : 'he-IL'

export function tr(he, ...args) {
  const text = isEn ? en[he] ?? he : he
  return args.length ? text.replace(/\{(\d+)\}/g, (_, i) => args[i] ?? '') : text
}

export function setLang(lang) {
  localStorage.setItem(KEY, lang)
  window.location.reload()
}
