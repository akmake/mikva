// פעם אחת, לפני השימוש הראשון: מה האפליקציה לא עושה, ואישור התנאים. נשמר במכשיר בלבד.
import { useEffect, useState } from 'react'
import { Preferences } from '@capacitor/preferences'
import { Moon, Stars } from './Sky'
import Waterline from './Waterline'
import LangSwitch from './LangSwitch'
import TermsSheet from '../sheets/TermsSheet'
import PrivacySheet from '../sheets/PrivacySheet'
import '../styles/account.css'
import { tr, DIR } from '../lib/i18n'

const KEY = 'mikva.consent.v1'

export default function ConsentGate({ children }) {
  const [state, setState] = useState('checking') // checking | ask | ok
  const [agreed, setAgreed] = useState(false)
  const [open, setOpen] = useState(null) // terms | privacy

  useEffect(() => {
    Preferences.get({ key: KEY }).then(({ value }) => setState(value ? 'ok' : 'ask'), () => setState('ask'))
  }, [])

  if (state === 'checking') return null
  if (state === 'ok') return children

  async function accept(e) {
    e.preventDefault()
    await Preferences.set({ key: KEY, value: JSON.stringify({ at: new Date().toISOString() }) })
    setState('ok')
  }

  return (
    <div className="ac" dir={DIR}>
      <LangSwitch className="ac-link" />
      <header className="ac-sky">
        <Stars />
        <Moon date={new Date()} size={56} />
        <h1>{tr('לפני שמתחילים')}</h1>
        <Waterline />
      </header>
      <main className="ac-body">
        <p className="ac-note">{tr('האפליקציה היא כלי עזר בלבד. היא אינה פוסקת הלכה, ובכל ספק יש לשאול רב.')}</p>
        <p className="ac-note">{tr('החישובים והזמנים עלולים להיות שגויים, ולכן כדאי לבדוק אותם לפני שמסתמכים עליהם.')}</p>
        <p className="ac-note">{tr('נתוני הלוח נשמרים בטלפון.')}</p>
        <p className="ac-legal">
          <button type="button" className="underline" onClick={() => setOpen('terms')}>{tr('תנאי שימוש')}</button>
          <button type="button" className="underline" onClick={() => setOpen('privacy')}>{tr('מדיניות פרטיות')}</button>
        </p>
        <form onSubmit={accept}>
          <label className="ac-agree">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>{tr('קראתי ואני מאשרת את תנאי השימוש ומדיניות הפרטיות.')}</span>
          </label>
          <button type="submit" className="ac-btn" disabled={!agreed}>{tr('להמשיך')}</button>
        </form>
      </main>
      {open === 'terms' && <TermsSheet onClose={() => setOpen(null)} />}
      {open === 'privacy' && <PrivacySheet onClose={() => setOpen(null)} />}
    </div>
  )
}
