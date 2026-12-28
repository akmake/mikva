import { Link, useSearchParams } from 'react-router-dom'
import { Page, useSite } from '../App'
import { privacyPolicy } from '../privacyText'
import { accessibilityStatement, termsOfUse } from '../termsText'

// טיוטות. לפני עלייה לאוויר צריך להשלים את הסוגריים המרובעים ולתת לעורך דין לעבור.
const Draft = () => <p className="test">טיוטה לבדיקה משפטית. הפרטים בסוגריים מרובעים עוד חסרים.</p>

// דף טקסט משפטי: אותו מבנה לתנאים ולפרטיות, בעברית ובאנגלית
function TextPage({ text, path }) {
  const { config } = useSite()
  const lang = useSearchParams()[0].get('lang') === 'en' ? 'en' : 'he'
  const doc = text(lang, { email: config.contactEmail })
  return (
    <Page title={doc.title} lead={doc.updated}>
      <Draft />
      <Link className="link" to={lang === 'en' ? path : `${path}?lang=en`}>{lang === 'en' ? 'עברית' : 'English'}</Link>
      <article className="legal" lang={lang} dir={lang === 'en' ? 'ltr' : 'rtl'}>
        {doc.sections.map(([heading, paragraphs]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {paragraphs.map((p) => <p key={p}>{p}</p>)}
          </section>
        ))}
      </article>
    </Page>
  )
}

export const Terms = () => <TextPage text={termsOfUse} path="/terms" />
export const Privacy = () => <TextPage text={privacyPolicy} path="/privacy" />
export const Accessibility = () => <TextPage text={accessibilityStatement} path="/accessibility" />

export function DeleteAccountPage() {
  const { user, config } = useSite()
  return (
    <Page title="מחיקת חשבון">
      <article className="legal">
        <p>מחיקת החשבון באפליקציה ״טהרה״ מוחקת את המייל, מזהה החשבון, פרטי המנוי ותוכן הסנכרון המוצפן שאצלנו, ומבטלת חיוב מתחדש שנעשה באתר. ייתכן שחברת הסליקה תשמור רישומי עסקאות כנדרש בחוק.</p>
        <p>נכנסים לחשבון, ובדף ״המנוי שלי״ לוחצים על ״מחיקת החשבון״.</p>
      </article>
      <Link className="btn" to="/account">{user ? 'לדף המנוי' : 'כניסה לחשבון'}</Link>
      {config.contactEmail && <p className="small">אין לך גישה לחשבון? כתבי אל <a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a>.</p>}
    </Page>
  )
}
