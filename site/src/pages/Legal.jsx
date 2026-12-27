import { Link, useSearchParams } from 'react-router-dom'
import { Page, useSite } from '../App'
import { privacyPolicy } from '../privacyText'

// טיוטות. לפני עלייה לאוויר צריך להשלים את הסוגריים המרובעים ולתת לעורך דין לעבור.
const Draft = () => <p className="test">טיוטה לבדיקה משפטית. הפרטים בסוגריים מרובעים עוד חסרים.</p>

export function Terms() {
  return (
    <Page title="תנאי שימוש">
      <Draft />
      <article className="legal">
        <h2>מי אנחנו</h2>
        <p>השירות מופעל על ידי [שם העסק], [מספר עוסק או חברה], [כתובת].</p>
        <h2>השירות</h2>
        <p>לוח עזר לטהרת המשפחה, תזכורות ומידע על מקוואות. האפליקציה היא כלי עזר בלבד ואינה פסיקת הלכה: בכל ספק יש לשאול רב. ייתכנו טעויות בזמנים ובפרטי מקוואות.</p>
        <h2>מנוי ותשלום</h2>
        <p>השימוש במנוי חודשי או שנתי, במחיר המוצג בעת ההצטרפות. המנוי מתחדש אוטומטית עד לביטול.</p>
        <h2>ביטול והחזר</h2>
        <p>אפשר לבטל בכל עת בדף ״המנוי שלי״, והגישה נשארת עד סוף התקופה ששולמה. זכויות הביטול וההחזר לפי חוק הגנת הצרכן שמורות. לבקשת החזר: [מייל לפניות].</p>
        <p>מנוי שנרכש דרך Apple או Google כפוף גם לתנאים שלהם, והביטול נעשה אצלם.</p>
      </article>
    </Page>
  )
}

export function Privacy() {
  const { config } = useSite()
  const lang = useSearchParams()[0].get('lang') === 'en' ? 'en' : 'he'
  const policy = privacyPolicy(lang, { email: config.contactEmail })
  return (
    <Page title={policy.title} lead={policy.updated}>
      <Draft />
      <Link className="link" to={lang === 'en' ? '/privacy' : '/privacy?lang=en'}>{lang === 'en' ? 'עברית' : 'English'}</Link>
      <article className="legal" lang={lang} dir={lang === 'en' ? 'ltr' : 'rtl'}>
        {policy.sections.map(([heading, paragraphs]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {paragraphs.map((p) => <p key={p}>{p}</p>)}
          </section>
        ))}
      </article>
    </Page>
  )
}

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
