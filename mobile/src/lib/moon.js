// מופע הירח ברגע נתון (קירוב אסטרונומי, Meeus פרק 48). לאיור בלבד.
const RAD = Math.PI / 180

export function moonAt(date) {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525
  const D = 297.8501921 + 445267.1114034 * T  // אלונגציה ממוצעת
  const M = (357.5291092 + 35999.0502909 * T) * RAD
  const Mp = (134.9633964 + 477198.8675055 * T) * RAD
  const d = D * RAD
  const i = 180 - D
    - 6.289 * Math.sin(Mp) + 2.1 * Math.sin(M) - 1.274 * Math.sin(2 * d - Mp)
    - 0.658 * Math.sin(2 * d) - 0.214 * Math.sin(2 * Mp) - 0.11 * Math.sin(d)
  return {
    lit: (1 + Math.cos(i * RAD)) / 2,         // החלק המואר, 0..1
    waxing: (((D % 360) + 360) % 360) < 180, // מתמלא: האור מימין (בחצי הכדור הצפוני)
  }
}
