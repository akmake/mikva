import { useEffect } from 'react'
import Icon from './Icon'
import { tr, DIR } from '../lib/i18n'

// ── כפתור ───────────────────────────────────────────────────────────────────
// tone: ink | blood | mikveh | quiet (קו מתאר)
const BTN = {
  ink:    'bg-rose text-paper-bright active:bg-rose-deep',
  blood:  'bg-blood text-paper-bright active:bg-[#8b1a34]',
  mikveh: 'bg-mikveh text-paper-bright active:bg-[#0f5461]',
  count:  'bg-count text-paper-bright active:bg-[#115765]',
  hefsek: 'bg-[#f0a63a] text-[#35200a] active:bg-[#dc9328]',
  quiet:  'bg-paper text-rose active:bg-rose-wash',
}
export function Button({ tone = 'ink', icon, children, className = '', size = 'lg', ...rest }) {
  const h = size === 'lg' ? 'h-14 text-[17px]' : 'h-11 text-[15px]'
  return (
    <button
      className={`flex w-full items-center justify-center gap-2.5 rounded font-bold transition-colors disabled:opacity-40 ${h} ${BTN[tone]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 20 : 18} stroke={1.8} />}
      {children}
    </button>
  )
}

// ── תווית-קטע: קו כפול דק + כותרת, כמו פרק בספר ────────────────────────────
export function SectionHead({ children, aside }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="sec-h">{children}</h2>
      {aside && <span className="text-[12px] text-ink-mute tabular">{aside}</span>}
    </div>
  )
}

// ── מתג ─────────────────────────────────────────────────────────────────────
export function Toggle({ on, onChange, disabled }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-[26px] w-[46px] shrink-0 rounded-full border transition-colors ${
        on ? 'border-rose bg-rose' : 'border-[#c6bbcd] bg-[#d9d1e0]'
      } ${disabled ? 'opacity-40' : ''}`}
    >
      <span
        className={`absolute top-[2px] h-[20px] w-[20px] rounded-full bg-paper-bright shadow-[0_1px_2px_rgba(0,0,0,0.3)] transition-all ${
          on ? 'end-[2px]' : 'start-[2px]'
        }`}
      />
    </button>
  )
}

// ── בורר מקטעים ──────────────────────────────────────────────────────────────
export function Segmented({ value, options, onChange }) {
  return (
    <div className="flex overflow-hidden rounded-md border border-rose/40 bg-paper-bright">
      {options.map((o, i) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-3.5 py-1.5 text-[13px] font-medium transition-colors ${i > 0 ? 'border-s border-rose/40' : ''} ${
            value === o.value ? 'bg-rose text-paper-bright' : 'text-ink-soft'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ── תיבת סימון ───────────────────────────────────────────────────────────────
export function Check({ checked, onChange, disabled, children }) {
  return (
    <button
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start gap-3 py-2.5 text-start"
    >
      <span
        className={`mt-[1px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-sm border transition-colors ${
          checked ? 'border-tahor bg-tahor text-paper-bright' : 'border-ink-faint bg-paper-bright'
        }`}
      >
        {checked && <Icon name="check" size={15} stroke={2.4} />}
      </span>
      <span className={`text-[15px] leading-snug ${checked ? 'text-ink-mute' : 'text-ink'}`}>{children}</span>
    </button>
  )
}

// ── גיליון תחתון ─────────────────────────────────────────────────────────────
export function Sheet({ title, eyebrow, onClose, children, footer }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  return (
    <div className="ui-sheet fixed inset-0 z-50 flex flex-col justify-end" dir={DIR}>
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="ui-sheet-panel relative mx-auto flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-sheet bg-paper-raised shadow-sheet">
        <div className="ui-sheet-handle flex justify-center pb-1 pt-2.5">
          <span className="h-[3px] w-9 rounded-full bg-ink-faint" />
        </div>
        <div className="flex items-start justify-between px-5 pb-3 pt-2">
          <div>
            {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
            <h2 className="font-serif text-[27px] leading-tight text-ink">{title}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label={tr("סגירה")}
            className="-me-1 flex h-11 w-11 items-center justify-center rounded-sm bg-paper text-ink-soft"
          >
            <Icon name="x" size={22} />
          </button>
        </div>
        <div className="scroll-clean min-h-0 flex-1 overflow-y-auto border-t border-rule px-5 pb-6 pt-4">{children}</div>
        {footer && (
          <div className="border-t border-rule bg-paper-raised px-5 pb-[calc(14px+env(safe-area-inset-bottom))] pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ── שורת אירוע בגיליון (פס צבעוני בצד + טקסט) ───────────────────────────────
export function EventRow({ color, title, sub, right, muted }) {
  return (
    <div
      className={`mb-2 flex min-h-[58px] items-stretch gap-3 rounded px-3 py-2.5 last:mb-0 ${muted ? 'opacity-55' : ''}`}
      style={{ background: `color-mix(in srgb, ${color} 11%, #fff)` }}
    >
      <span className="w-[5px] shrink-0 rounded-full" style={{ background: color }} />
      <div className="min-w-0 flex-1 self-center">
        <p className={`text-[16px] font-semibold leading-tight ${muted ? 'line-through' : ''}`}>{title}</p>
        {sub && <p className="mt-0.5 text-[13px] text-ink-soft">{sub}</p>}
      </div>
      {right}
    </div>
  )
}
