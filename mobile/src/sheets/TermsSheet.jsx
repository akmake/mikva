import DocSheet from './DocSheet'
import { isEn } from '../lib/i18n'
import { termsOfUse } from '../../../site/src/termsText.js'

export default function TermsSheet({ onClose }) {
  return <DocSheet doc={termsOfUse(isEn ? 'en' : 'he', { email: import.meta.env.VITE_CONTACT_EMAIL })} onClose={onClose} />
}
