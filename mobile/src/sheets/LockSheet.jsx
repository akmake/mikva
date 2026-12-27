import { useEffect, useState } from 'react'
import { Sheet, Button } from '../ui/controls'
import PinPad from '../ui/PinPad'
import { checkPin, hasLock, removePin, setPin } from '../lib/lock'
import '../styles/lock.css'
import { tr } from '../lib/i18n'

export default function LockSheet({ onClose }) {
  const [step, setStep] = useState(null) // menu | current | new | again | done
  const [on, setOn] = useState(false)
  const [first, setFirst] = useState('')
  const [then, setThen] = useState('new') // מה קורה אחרי אימות הקוד הנוכחי

  useEffect(() => { hasLock().then((has) => { setOn(has); setStep(has ? 'menu' : 'new') }) }, [])

  async function pin(value) {
    if (step === 'current') {
      const result = await checkPin(value)
      if (!result.ok) return result.wait ? tr("אפשר לנסות שוב בעוד {0} שניות.", result.wait) : tr("הקוד לא נכון.")
      if (then === 'remove') { await removePin(); setOn(false); setStep('done') } else setStep('new')
    } else if (step === 'new') {
      setFirst(value); setStep('again')
    } else if (value !== first) {
      setStep('new')
      return tr("הקודים לא זהים. נסי שוב.")
    } else {
      await setPin(value); setOn(true); setStep('done')
    }
  }

  const titles = { current: tr("הקוד הנוכחי"), new: tr("בחרי קוד של 4 ספרות"), again: tr("עוד פעם, לוודא") }

  return (
    <Sheet title={tr("קוד נעילה")} onClose={onClose}>
      {step === 'menu' && (
        <div className="grid gap-3">
          <p className="text-[15px] text-ink-soft">{tr("האפליקציה נעולה בקוד.")}</p>
          <Button onClick={() => { setThen('new'); setStep('current') }}>{tr("להחליף קוד")}</Button>
          <Button tone="quiet" onClick={() => { setThen('remove'); setStep('current') }}>{tr("לבטל את הנעילה")}</Button>
        </div>
      )}
      {titles[step] && (
        <div className="grid justify-items-center gap-2">
          <p className="text-[17px] font-bold">{titles[step]}</p>
          <div className="pin-light"><PinPad onPin={pin} /></div>
          {step === 'new' && <p className="text-center text-[13px] leading-snug text-ink-soft">{tr("הווידג׳ט במסך הבית לא ננעל. כדי שלא יגלה פרטים אפשר להפעיל ״נוסח דיסקרטי״ בתזכורות.")}</p>}
        </div>
      )}
      {step === 'done' && (
        <div className="grid gap-3 text-center">
          <p className="text-[17px] font-bold">{on ? tr("הקוד הופעל") : tr("הנעילה בוטלה")}</p>
          <Button onClick={onClose}>{tr("סגירה")}</Button>
        </div>
      )}
    </Sheet>
  )
}
