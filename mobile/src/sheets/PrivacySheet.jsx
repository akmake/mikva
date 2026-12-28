import DocSheet from './DocSheet'
import { isEn } from '../lib/i18n'
// אותו נוסח כמו באתר
import { privacyPolicy } from '../../../site/src/privacyText.js'

export default function PrivacySheet({ onClose }) {
  return <DocSheet doc={privacyPolicy(isEn ? 'en' : 'he', { email: import.meta.env.VITE_CONTACT_EMAIL })} onClose={onClose} />
}
