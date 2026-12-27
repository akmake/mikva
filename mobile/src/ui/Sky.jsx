// השמיים של המסכים: ירח לפי המופע האמיתי באותו רגע, שמש ביום, וכוכבים בלילה. איור בלבד.
import { useId } from 'react'
import { moonAt } from '../lib/moon'

const R = 44

// החלק המואר: חצי עיגול חיצוני + קו האור (חצי אליפסה). במתמלא האור מימין, בחסר משמאל.
function litPath(lit) {
  const k = 1 - 2 * lit
  // סהרון דק מדי נעלם בגודל קטן — שומרים מינימום של אור
  const rx = R * (k > 0 ? Math.min(k, 0.86) : -k)
  const sweep = k > 0 ? 0 : 1
  return `M 0 ${-R} A ${R} ${R} 0 0 1 0 ${R} A ${rx} ${R} 0 0 ${sweep} 0 ${-R} Z`
}

export function Moon({ date, size = 76, tone = 'sky' }) {
  const { lit, waxing } = moonAt(date)
  const id = useId()
  return (
    <svg className="moon" data-tone={tone} width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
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

export function Sun({ size = 76 }) {
  return (
    <svg className="sun" width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
      <g className="sun-rays">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M 0 -36 V -47" transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <circle className="sun-disc" r="28" />
    </svg>
  )
}

// מיקומים קבועים (באחוזים) — כדי שהשמיים לא "יקפצו" בין רינדורים
const DOTS = [[6, 30], [13, 64], [23, 11], [31, 47], [38, 20], [47, 8], [53, 39], [61, 16], [69, 55], [77, 6], [84, 34], [93, 19], [96, 61], [3, 85], [58, 74]]
const SPARKS = [[18, 24, 1], [43, 58, 0.7], [72, 28, 0.85]]

export function Stars() {
  return (
    <div className="stars" aria-hidden="true">
      {DOTS.map(([x, y], i) => (
        <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: i % 3 ? 2 : 3, height: i % 3 ? 2 : 3 }} />
      ))}
      {SPARKS.map(([x, y, s], i) => (
        <svg key={`s${i}`} style={{ left: `${x}%`, top: `${y}%` }} width={12 * s} height={12 * s} viewBox="0 0 12 12">
          <path d="M6 0 C6.6 4 8 5.4 12 6 C8 6.6 6.6 8 6 12 C5.4 8 4 6.6 0 6 C4 5.4 5.4 4 6 0Z" />
        </svg>
      ))}
    </div>
  )
}
