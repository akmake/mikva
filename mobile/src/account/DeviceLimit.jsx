import { useState } from 'react'
import { useAccount } from './AccountGate'
import { DeleteAccount, DeviceList, LegalLinks } from './shared'
import { Moon, Stars } from '../ui/Sky'
import Waterline from '../ui/Waterline'
import { tr, DIR } from '../lib/i18n'

// מכשיר שלישי: מסירים אחד מהשניים המחוברים, והמכשיר הזה נכנס במקומו.
export default function DeviceLimit() {
  const account = useAccount()
  const [busy, setBusy] = useState(false)

  return (
    <div className="ac" dir={DIR}>
      <header className="ac-sky">
        <Stars />
        <Moon date={new Date()} size={56} />
        <h1>{tr("כבר מחוברים שני מכשירים")}</h1>
        <p>{tr("מנוי אחד מתאים לשני מכשירים, טלפון או מחשב")}</p>
        <Waterline />
      </header>
      <main className="ac-body">
        <p className="ac-note">{tr("כדי להיכנס כאן צריך להסיר אחד מהם. במכשיר שיוסר לא נמחק שום נתון.")}</p>
        <DeviceList />
        <button type="button" className="ac-btn ac-btn-quiet" disabled={busy} onClick={async () => { setBusy(true); await account.recheck(); setBusy(false) }}>
          {busy ? tr("בודקת…") : tr("לבדוק שוב")}
        </button>
        <div className="ac-foot">
          <p>{tr("מחובר:") + " "}<bdi>{account.email}</bdi></p>
          <button type="button" className="ac-link" onClick={account.signOut}>{tr("יציאה מהחשבון")}</button>
          <DeleteAccount />
        </div>
        <LegalLinks />
      </main>
    </div>
  )
}
