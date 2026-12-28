import DocSheet from './DocSheet'
import { isEn } from '../lib/i18n'
import { accessibilityStatement } from '../../../site/src/termsText.js'

export default function AccessibilitySheet({ onClose }) {
  return <DocSheet doc={accessibilityStatement(isEn ? 'en' : 'he', { email: import.meta.env.VITE_CONTACT_EMAIL })} onClose={onClose} />
}
