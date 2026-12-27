import { Sheet } from '../ui/controls'
import { isEn, tr } from '../lib/i18n'
// אותו נוסח כמו באתר
import { privacyPolicy } from '../../../site/src/privacyText.js'

export default function PrivacySheet({ onClose }) {
  const policy = privacyPolicy(isEn ? 'en' : 'he', { email: import.meta.env.VITE_CONTACT_EMAIL })
  return (
    <Sheet title={tr("מדיניות פרטיות")} onClose={onClose}>
      <div className="grid gap-4 text-[14px] leading-relaxed">
        <p className="text-[12px] text-ink-mute">{policy.updated}</p>
        {policy.sections.map(([heading, paragraphs]) => (
          <section key={heading} className="grid gap-1.5">
            <h3 className="text-[16px] font-bold">{heading}</h3>
            {paragraphs.map((p) => <p key={p} className="text-ink-soft">{p}</p>)}
          </section>
        ))}
      </div>
    </Sheet>
  )
}
