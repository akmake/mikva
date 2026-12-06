// סמלי אפליקציות הניווט, מצוירים כ-SVG מוטמע (עובד אופליין וחד בכל גודל).
// הסמלים שייכים לבעליהם ומשמשים כאן רק לזיהוי כפתור הניווט המתאים.

export function WazeLogo({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" fill="#33ccff" />
      <path
        d="M54 23c-15.500 0-26.500 10.500-26.500 26 0 6-2.500 9-8 9.500 3 8 12 11.500 20 12.500 4 .8 9 1.200 14.500 1.200 16 0 25-10.500 25-25S69.500 23 54 23Z"
        fill="#fff" stroke="#000" strokeWidth="4.600" strokeLinejoin="round"
      />
      <circle cx="40" cy="72.500" r="7" fill="#000" />
      <circle cx="60" cy="73.500" r="7" fill="#000" />
      <circle cx="47" cy="41" r="3.600" fill="#000" />
      <circle cx="64" cy="41" r="3.600" fill="#000" />
      <path d="M46 52c2.500 5 6 7 10 7s8-2.200 10-7" fill="none" stroke="#000" strokeWidth="3.600" strokeLinecap="round" />
    </svg>
  )
}

// הסיכה לפי הלוגו: כחול כהה ובהיר למעלה, אדום משמאל, צהוב באלכסון וירוק מימין ולמטה
export function GoogleMapsLogo({ size = 44 }) {
  const pin = 'M139 103C139 49 183 5 237 5s98 44 98 98c0 32-13 52-29 74-21 28-48 51-57 91-3 14-7 18-12 18s-9-4-12-18c-9-40-36-63-57-91-16-22-29-42-29-74Z'
  return (
    <svg width={size} height={size} viewBox="96 4 282 283" aria-hidden="true">
      <defs><clipPath id="gm-pin"><path d={pin} /></clipPath></defs>
      <g clipPath="url(#gm-pin)">
        <rect x="96" width="282" height="290" fill="#34a853" />
        <path d="M130 -4H345V35L190 213H130Z" fill="#fbbc04" />
        <path d="M210 79 280 -4h65v39L327 56l-62 71Z" fill="#4285f4" />
        <path d="M130 -4H280L130 174Z" fill="#ea4335" />
        <path d="M130 -4H280L210 79 130 11Z" fill="#1a73e8" />
      </g>
      <circle cx="238" cy="101" r="37" fill="#fff" />
    </svg>
  )
}

export function AppleMapsLogo({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs><clipPath id="am-box"><rect x="1" y="1" width="46" height="46" rx="11" /></clipPath></defs>
      <g clipPath="url(#am-box)">
        <rect width="48" height="48" fill="#e9f0dc" />
        <path d="M0 0H20L0 22Z" fill="#7fd36b" />
        <path d="M48 26V48H24Z" fill="#7cc8f5" />
        <path d="M-2 40 50 6" stroke="#ffcc33" strokeWidth="10" />
        <path d="M17 -2V50" stroke="#fff" strokeWidth="7" />
        <path d="M-2 40 50 6" stroke="#f6b21a" strokeWidth="1.200" />
      </g>
      <circle cx="30" cy="19" r="11" fill="#1e88ff" stroke="#fff" strokeWidth="2.400" />
      <path d="M30 12.500 35 24.500 30 21.800 25 24.500Z" fill="#fff" />
      <rect x="1" y="1" width="46" height="46" rx="11" fill="none" stroke="#24122f" strokeOpacity=".14" />
    </svg>
  )
}
