import { useEffect, useState } from 'react'
import { Sheet } from '../ui/controls'
import { tr } from '../lib/i18n'

// רישיונות של ספריות, גופנים ומפות. הקובץ נבנה ב־scripts/buildLicenses.mjs
export default function LicensesSheet({ onClose }) {
  const [text, setText] = useState('')
  useEffect(() => {
    fetch('licenses.txt').then((r) => r.text()).then(setText, () => setText(tr('משהו לא הצליח. נסי שוב.')))
  }, [])
  return (
    <Sheet title={tr('רישיונות')} onClose={onClose}>
      <pre dir="ltr" className="whitespace-pre-wrap break-words text-start font-mono text-[11px] leading-relaxed text-ink-soft">{text || tr('רגע…')}</pre>
    </Sheet>
  )
}
