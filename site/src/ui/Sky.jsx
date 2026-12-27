// אותם שמיים, ירח וגלים כמו באפליקציה (mobile/src/ui).
import { useId } from 'react'
import { moonAt } from './moon'

const R = 44
function litPath(lit) {
  const k = 1 - 2 * lit
  const rx = R * (k > 0 ? Math.min(k, 0.86) : -k)
  return `M 0 ${-R} A ${R} ${R} 0 0 1 0 ${R} A ${rx} ${R} 0 0 ${k > 0 ? 0 : 1} 0 ${-R} Z`
}

export function Moon({ size = 76 }) {
  const { lit, waxing } = moonAt(new Date())
  const id = useId()
  return (
    <svg className="moon" width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
      <circle className="moon-dark" r={R} />
      <clipPath id={id}><path d={litPath(lit)} transform={waxing ? undefined : 'scale(-1 1)'} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <circle className="moon-lit" r={R} />
        <circle className="moon-sea" cx="-14" cy="-15" r="11" />
        <circle className="moon-sea" cx="17" cy="6" r="15" />
        <circle className="moon-sea" cx="-8" cy="23" r="7" />
        <circle className="moon-sea" cx="22" cy="-24" r="5" />
      </g>
    </svg>
  )
}

const DOTS = [[4, 18], [9, 62], [17, 34], [24, 8], [33, 26], [64, 14], [71, 58], [79, 9], [86, 38], [94, 22], [97, 66], [3, 84], [90, 82]]
const SPARKS = [[18, 46, 1], [83, 30, 0.85], [68, 74, 0.6]]

export function Stars() {
  return (
    <div className="stars" aria-hidden="true">
      {DOTS.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: i % 3 ? 2 : 3, height: i % 3 ? 2 : 3 }} />)}
      {SPARKS.map(([x, y, s], i) => (
        <svg key={`s${i}`} style={{ left: `${x}%`, top: `${y}%` }} width={12 * s} height={12 * s} viewBox="0 0 12 12">
          <path d="M6 0 C6.6 4 8 5.4 12 6 C8 6.6 6.6 8 6 12 C5.4 8 4 6.6 0 6 C4 5.4 5.4 4 6 0Z" />
        </svg>
      ))}
    </div>
  )
}

// שתי שכבות מים; הדוגמה חוזרת ברוחב קבוע, כך שהגל לא נמתח במסך רחב
export function Water({ foam }) {
  const wave = (y, a) => `M0 ${y} q 30 -${a} 60 0 t 60 0 V56 H0 Z`
  return (
    <svg className="water" width="100%" height="48" aria-hidden="true">
      <defs>
        <pattern id="w1" width="120" height="64" patternUnits="userSpaceOnUse">
          <path d={wave(16, 14)} fill="#8fdde2" />
          <path d="M0 16 q 30 -14 60 0 t 60 0" fill="none" stroke="#fff" strokeWidth="2.5" />
        </pattern>
        <pattern id="w2" width="120" height="64" patternUnits="userSpaceOnUse" x="-34">
          <path d={wave(32, 12)} fill="#197f91" />
        </pattern>
        <pattern id="w3" width="120" height="48" patternUnits="userSpaceOnUse" x="-70">
          <path d={wave(44, 8)} fill="#fff" />
        </pattern>
      </defs>
      <rect width="100%" height="48" fill="url(#w1)" />
      <rect width="100%" height="48" fill="url(#w2)" />
      {foam && <rect width="100%" height="48" fill="url(#w3)" />}
    </svg>
  )
}
