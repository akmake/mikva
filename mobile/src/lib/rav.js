// בדיקת הפרטים של רב שמוצע למאגר. אותם כללים נבדקים גם בסקריפט האישור.

export function validPhone(value) {
  const d = String(value ?? '').replace(/[\s\-()./]/g, '')
  return /^0\d{8,9}$/.test(d) || /^\+\d{9,15}$/.test(d)
}

export const validHouse = (value) => /^\d{1,4}\s?[א-תA-Za-z]?(\/\d+)?$/.test(String(value ?? '').trim())

export function ravSubmission(f) {
  const t = (v) => String(v ?? '').trim()
  const address = `${t(f.street)} ${t(f.house)}`
  // השורה האחרונה בהודעה נקראת על ידי scripts/addRabbi.cjs
  const approve = { who: t(f.name), phone: t(f.phone), city: t(f.city), address, hours: t(f.hours), note: t(f.details) }
  return {
    kind: 'רב',
    city: approve.city,
    name: approve.who,
    address,
    phone: approve.phone,
    details: [f.hours && `שעות: ${t(f.hours)}`, t(f.details), `לאישור: ${JSON.stringify(approve)}`].filter(Boolean).join('\n'),
  }
}
