import { useEffect, useState } from 'react'
import { PIN_LENGTH } from '../lib/lock'
import { tr } from '../lib/i18n'

// מקלדת ספרות לקוד. onPin מקבל קוד מלא ומחזיר הודעת שגיאה, אם יש.
export default function PinPad({ onPin }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function add(digit) {
    if (busy || pin.length >= PIN_LENGTH) return
    const next = pin + digit
    setPin(next)
    setError('')
    if (next.length < PIN_LENGTH) return
    setBusy(true)
    const message = await onPin(next)
    setError(message ?? '')
    setPin('')
    setBusy(false)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) add(e.key)
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="pin">
      <div className="pin-dots" role="status" aria-label={`${pin.length} / ${PIN_LENGTH}`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => <i key={i} data-on={i < pin.length || undefined} />)}
      </div>
      <p className="pin-error" role="alert">{error}</p>
      <div className="pin-keys" dir="ltr">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} type="button" onClick={() => add(d)}>{d}</button>)}
        <span />
        <button type="button" onClick={() => add('0')}>0</button>
        <button type="button" aria-label={tr("מחיקת ספרה")} onClick={() => setPin((p) => p.slice(0, -1))}>⌫</button>
      </div>
    </div>
  )
}
