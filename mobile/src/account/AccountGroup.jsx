import { DeleteAccount, DeviceList, LegalLinks } from './shared'
import { useAccount } from './AccountGate'
import { tr, LOCALE } from '../lib/i18n'

// קבוצת "חשבון ומנוי" בהגדרות. מוצגת רק כשהשער פועל.
export default function AccountGroup({ Group }) {
  const account = useAccount()
  if (!account.enabled) return null
  const until = account.info?.expiresAt && new Date(account.info.expiresAt).toLocaleDateString(LOCALE)

  return (
    <Group title={tr("חשבון ומנוי")}>
      <div className="py-4">
        <p className="text-[16px] font-medium leading-tight"><bdi>{account.email}</bdi></p>
        {until && <p className="mt-1 text-[13px] text-ink-soft">{tr("התקופה הנוכחית עד") + " "}{until}</p>}
        {account.info?.devices?.length > 0 && <p className="mt-3 text-[13px] text-ink-soft">{tr("מכשירים מחוברים (עד שניים)")}</p>}
        <DeviceList />
        {account.manageUrl && <a className="ac-btn ac-manage" href={account.manageUrl} target="_blank" rel="noreferrer">{tr("ניהול המנוי וביטול")}</a>}
        <button type="button" className="ac-link" onClick={account.signOut}>{tr("יציאה מהחשבון")}</button>
        <DeleteAccount />
        <LegalLinks />
      </div>
    </Group>
  )
}
