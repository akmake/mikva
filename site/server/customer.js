// שם מלא וטלפון לתשלום (חברת הסליקה דורשת אותם). מועברים אליה ולא נשמרים אצלנו.
export function parseCustomer(body) {
  const fullName = String(body?.fullName ?? '').replace(/\s+/g, ' ').trim()
  let phone = String(body?.phone ?? '').replace(/[\s-]/g, '')
  phone = phone.replace(/^\+?972/, '0')

  // לפחות שני שמות, אותיות בלבד (וגרש או מקף)
  if (!/^[\p{L}'׳״"-]{2,}( [\p{L}'׳״"-]+)+$/u.test(fullName) || fullName.length > 60) return { error: 'צריך שם פרטי ושם משפחה' }
  if (!/^05\d{8}$/.test(phone)) return { error: 'צריך מספר טלפון נייד ישראלי' }
  return { fullName, phone }
}
