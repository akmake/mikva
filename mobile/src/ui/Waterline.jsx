// קו המים שמתחת לשדה העליון — אותה שפה כמו איור המים במסך הבית
export default function Waterline() {
  const row = (x, y, a) => `M${x} ${y} q 15 -${a} 30 0${' t 30 0'.repeat(12)}`
  return (
    <svg className="cl-water" viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${row(0, 14, 9)} V40 H0 Z`} fill="#8fdde2" />
      <path d={`${row(-15, 27, 8)} V40 H-15 Z`} fill="#197f91" />
      <path d={row(0, 14, 9)} fill="none" stroke="#fff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
