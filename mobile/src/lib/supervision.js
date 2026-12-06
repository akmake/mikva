// שני גופי פיקוח נפרדים, ובנפרד מהם "בור חב״ד" (בור על גבי בור) שהוא מבנה המקווה ולא פיקוח.
// כל סימון מוצג רק כשהמקור כותב אותו במפורש.
export function supervisorsOf(m) {
  const list = typeof m.supervisors === 'string' ? JSON.parse(m.supervisors) : (m.supervisors ?? [])
  // כשיש שניהם — חב״ד מוצג ראשון
  return ['chabad', 'center'].filter((s) => list.includes(s))
}
export const hasBorChabad = (m) => /בור\s*חב|בור על גבי בור/.test(m.services ?? '')

// קבוצה לצביעה על המפה: חב״ד (כולל כשיש שניהם) · המרכז הארצי · ללא ציון
export const supervisionKind = (m) => supervisorsOf(m)[0] ?? 'none'

export const SUPERVISION_COLOR = { chabad: '#1463b8', center: '#2b7a5a', none: '#f08a2e' }
