import { DeleteAccount, LegalLinks } from './shared'
import { useAccount } from './AccountGate'

// קבוצת "חשבון ומנוי" בהגדרות. מוצגת רק כשהשער פועל.
export default function AccountGroup({ Group }) {
  const account = useAccount()
  if (!account.enabled) return null
  const until = account.info?.expiresAt && new Date(account.info.expiresAt).toLocaleDateString('he-IL')

  return (
    <Group title="חשבון ומנוי">
      <div className="py-4">
        <p className="text-[16px] font-medium leading-tight"><bdi>{account.email}</bdi></p>
        {until && <p className="mt-1 text-[13px] text-ink-soft">התקופה הנוכחית עד {until}</p>}
        {account.manageUrl && <a className="ac-btn ac-manage" href={account.manageUrl} target="_blank" rel="noreferrer">ניהול המנוי וביטול</a>}
        <button type="button" className="ac-link" onClick={account.signOut}>יציאה מהחשבון</button>
        <DeleteAccount />
        <LegalLinks />
      </div>
    </Group>
  )
}
