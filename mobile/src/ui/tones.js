import { tr } from '../lib/i18n'
// מיפוי "גוון" סמנטי (שמגיע מ-lib/status.js) לצבעי מערכת העיצוב.
// bg = רקע תא; fg = צבע טקסט קריא עליו.
export const TONES = {
  none:        { bg: '#f6f4f8', fg: '#24122f' },
  blood:       { bg: '#a8213f', fg: '#ffffff' },
  bloodMid:    { bg: '#c2506b', fg: '#ffffff' },
  bloodTint:   { bg: '#efc3d0', fg: '#4a0f1e' },
  bloodWash:   { bg: '#f8e1e8', fg: '#4a0f1e' },
  hefsek:      { bg: '#f6cd4f', fg: '#35260a' },
  countDeep:   { bg: '#197f91', fg: '#ffffff' },
  countTint:   { bg: '#a4dde7', fg: '#0b3b44' },
  countWash:   { bg: '#d0f0f4', fg: '#0b3b44' },
  mikveh:      { bg: '#197f91', fg: '#ffffff' },
  mikvehTint:  { bg: '#7fcbd8', fg: '#0b3b44' },
  concernTint: { bg: '#f79a45', fg: '#3f1d03' },
  concernWash: { bg: '#f79a45', fg: '#3f1d03' },
  passedTint:  { bg: '#dbd3e3', fg: '#43374d' },
  passedWash:  { bg: '#ebe6f0', fg: '#43374d' },
  tahorTint:   { bg: '#c2e5d1', fg: '#123a26' },
  tahorWash:   { bg: '#def1e6', fg: '#123a26' },
}

// רמזור: אדום = אסורה, כתום = חשש, ירוק = טהורה ומותרת
export const LEVELS = {
  red:    { color: '#a8213f', tint: '#efc3d0', glyph: 'x',     word: tr("אסורה") },
  amber:  { color: '#BC5A1E', tint: '#EBC9A4', glyph: 'alert', word: tr("חשש") },
  green:  { color: '#2b7a5a', tint: '#BDDCC6', glyph: 'check', word: tr("טהורה") },
}
