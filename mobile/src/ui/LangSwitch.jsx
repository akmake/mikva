import { isEn, setLang } from '../lib/i18n'

// כתוב בשפה של היעד, כדי שמי שלא קוראת את השפה הנוכחית תמצא אותו
export default function LangSwitch({ className = '' }) {
  return (
    <button type="button" className={className} lang={isEn ? 'he' : 'en'} onClick={() => setLang(isEn ? 'he' : 'en')}>
      {isEn ? 'עברית' : 'English'}
    </button>
  )
}
