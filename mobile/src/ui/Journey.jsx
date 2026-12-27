import { tr } from '../lib/i18n'
// "המדרגות אל המים" — האיור המרכזי של מסך הבית. הדרך כולה כמדרגות מקווה:
// 5 ימי המתנה, אחריהם 7 ימים נקיים, ובתחתית המים. המדרגה של היום מוארת.
// pos: 1..5 = יום בהמתנה · 6..12 = יום נקי 1..7 · 13 = הגיעה למים · null = טהורה (מים בלבד).
// stalled = הספירה נפסקה (המדרגה של היום מסומנת באדום). אין כאן שום חישוב — רק ציור.

const W = 360
const H = 176
const WATER_W = 84
const STEP = (W - WATER_W) / 12
const top = (i) => 22 + i * 8

// קו גל (פתוח) ושטח המים שמתחתיו
const crest = (y, x0, x1, amp = 4, len = 24) => {
  let d = `M ${x0 - len} ${y}`
  for (let x = x0 - len; x < x1 + len; x += len) d += ` q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`
  return d
}
const wave = (y, x0, x1, amp, len) => `${crest(y, x0, x1, amp, len)} V ${H} H ${x0 - len} Z`

// שכבת מים אחת: שטח + קצף לבן על קו הגל
function Water({ kind, tone, y, amp, len }) {
  return (
    <g className={`jr-g-${kind}`}>
      <path className={`jr-water-${kind}`} d={wave(y, 0, W, amp, len)} />
      <path className={`jr-crest ${tone}`} d={crest(y, 0, W, amp, len)} />
    </g>
  )
}

function Sea() {
  return (
    <defs>
      <linearGradient id="jr-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a6ecee" />
        <stop offset="1" stopColor="#3fb0c2" />
      </linearGradient>
    </defs>
  )
}

export default function Journey({ pos, stalled = false }) {
  if (pos == null) {
    return (
      <svg className="jr jr-calm" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <Sea />
        <Water kind="back" tone="a" y={106} amp={9} len={60} />
        <Water kind="mid" tone="b" y={130} amp={8} len={48} />
        <Water kind="front" tone="c" y={154} amp={6} len={36} />
      </svg>
    )
  }

  const atWater = pos >= 13
  const label = atWater ? null : pos <= 5 ? pos : pos - 5
  const cur = Math.min(pos, 12) - 1
  const curX = W - (cur + 0.5) * STEP

  return (
    <figure className="jr-wrap" data-water={atWater}>
      <svg
        className="jr" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={atWater ? tr("כל המדרגות הושלמו, מוכנה לטבילה")
          : pos <= 5 ? tr("יום {0} מתוך 5 ימי ההמתנה", label) : tr("יום {0} מתוך 7 ימים נקיים", label)}
      >
        <Sea />
        {/* מים מאחורי המדרגות — נראים כבריכה משמאלן */}
        <Water kind="back" tone="a" y={124} amp={8} len={34} />
        {Array.from({ length: 12 }, (_, i) => {
          const n = i + 1
          const state = n < pos ? 'done' : n === pos ? (stalled ? 'stalled' : 'now') : 'next'
          return (
            <g key={i} className="jr-step" data-state={state} data-kind={i < 5 ? 'wait' : 'clean'} style={{ animationDelay: `${i * 35}ms` }}>
              {/* גוף המדרגה, ומעליו "שלח" בהיר שנותן לה עומק של אבן */}
              <rect className="jr-riser" x={W - n * STEP} y={top(i)} width={STEP + 0.4} height={H - top(i)} />
              <rect className="jr-tread" x={W - n * STEP} y={top(i)} width={STEP + 0.4} height="5" />
            </g>
          )
        })}

        {/* מים לפני המדרגות (שקופים — המדרגות יורדות לתוכם), והעומק בתחתית */}
        <Water kind="mid" tone="b" y={146} amp={7} len={30} />
        <Water kind="front" tone="c" y={166} amp={4} len={26} />
        {/* אדוות בבריכה */}
        <path className="jr-crest c" d={`M 14 136 h 22 M 48 141 h 16 M 24 157 h 18`} />

        {/* סמן "היום" */}
        {atWater ? (
          <g transform={`translate(${WATER_W / 2} 104)`}>
            <circle className="jr-marker" r="13" />
            <path className="jr-tick" d="M -5 0 L -1.5 4 L 6 -4" fill="none" stroke="#24122f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : (
          <g transform={`translate(${curX} ${top(cur) - 15})`}>
            <circle className="jr-marker" data-stalled={stalled} r="12" />
            <text className="jr-num" textAnchor="middle" dy="4.6">{label}</text>
          </g>
        )}
      </svg>
      <figcaption className="jr-legend">
        <span data-on={pos <= 5}>{tr("ימי המתנה")}</span>
        <span data-on={pos > 5 && pos <= 12}>{tr("שבעה נקיים")}</span>
        <span data-on={atWater}>{tr("מקווה")}</span>
      </figcaption>
    </figure>
  )
}
