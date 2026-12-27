import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Footer, Nav, useSite } from '../App'
import { Moon, Stars, Water } from '../ui/Sky'
import Plans from './Plans'

// צילום אמיתי מהאפליקציה (עם נתוני הדגמה)
function Phone({ shot, alt, lazy = true }) {
  return (
    <figure className="phone">
      <img src={`/shots/${shot}.png`} alt={alt} width="780" height="1688" loading={lazy ? 'lazy' : 'eager'} />
    </figure>
  )
}

function Feature({ title, shot, alt, flip, children }) {
  return (
    <section className={flip ? 'feature feature-flip' : 'feature'}>
      <div className="wrap feature-in">
        <div className="feature-text">
          <h2>{title}</h2>
          {children}
        </div>
        <div className="niche"><Phone shot={shot} alt={alt} /></div>
      </div>
    </section>
  )
}

const QUESTIONS = [
  ['מה נשמר אצלכם?', 'כתובת המייל, פרטי המנוי, ולכל מכשיר מחובר מזהה אקראי וסוג. נתוני המחזור וההגדרות נשארים במכשיר. אם מפעילים סנכרון בין בני הזוג, הם עוברים דרכנו מוצפנים ואיננו יכולים לקרוא אותם. יש גם גיבוי מוצפן ל־Google Drive שלך.'],
  ['בכמה מכשירים אפשר להשתמש?', 'בשניים לכל חשבון, טלפון או מחשב. כדי לעבור למכשיר שלישי מסירים אחד. אפשר להפעיל סנכרון, ואז שני המכשירים רואים את אותם נתונים בזמן אמת.'],
  ['איך מבטלים?', 'בדף ״המנוי שלי״. הגישה נשארת עד סוף התקופה ששולמה. מנוי שנרכש בחנות האפליקציות מבטלים שם.'],
  ['האם זה מחליף שאלה לרב?', 'לא. זה לוח עזר לחישובים ולתזכורות. בכל ספק שואלים רב.'],
]

export default function Home() {
  const { plans } = useSite().config
  const [plan, setPlan] = useState('annual')
  const navigate = useNavigate()

  return (
    <>
      <header className="hero">
        <Stars />
        <div className="wrap"><Nav /></div>
        <div className="wrap hero-in">
          <div className="hero-text">
            <h1>טהרה</h1>
            <p className="hero-lead">לוח טהרת המשפחה שמחשב בשבילך, ומזכיר בזמן.</p>
            <p className="hero-sub">ימי המתנה, הפסק טהרה, שבעה נקיים, ליל הטבילה וימי הפרישה, בלוח עברי אחד.</p>
            <div className="hero-actions">
              <a className="btn" href="#join">להצטרפות</a>
              <span><bdi>₪{plans.monthly.price}</bdi> לחודש, או <bdi>₪{plans.annual.price}</bdi> לשנה</span>
            </div>
          </div>
          <div className="hero-art">
            <Moon size={132} />
            <Phone shot="today" alt="המסך הראשי: ספירת שבעה נקיים, היום השלישי" lazy={false} />
          </div>
        </div>
        <Water foam />
      </header>

      <main>
        <Feature title="כל החודש במבט אחד" shot="calendar" alt="לוח שנה עברי עם ימים צבועים לפי המצב">
          <p>כל יום צבוע לפי המצב שלו, וכל יום מחולק ללילה וליום. אפשר לעבור ללוח לועזי, ולבחור אם החגים מחושבים לפי ארץ ישראל או חוץ לארץ.</p>
          <p>לוחצים על יום כדי לרשום ראייה, בדיקה או טבילה.</p>
        </Feature>

        <Feature flip title="לא שוכחים כלום לפני הטבילה" shot="checklist" alt="רשימת הכנה לטבילה עם תיבות סימון">
          <p>רשימה מסודרת של מה להסיר, מה לנקות ומה להביא איתך. מסמנים תוך כדי ההכנה, ובכל פעם הרשימה מתחילה מחדש.</p>
        </Feature>

        <Feature title="מקווה קרוב, בלי לחפש" shot="mikvaot" alt="מפת המקוואות בבני ברק">
          <p>יותר מאלף מקוואות על מפה שנמצאת בתוך המכשיר. מחפשים לפי עיר או כתובת, רואים את פרטי המקום ומנווטים ב־Waze או בגוגל מפות.</p>
        </Feature>

        <section className="gentle">
          <div className="wrap gentle-in">
            <img className="arch" src="/photos/flowers.jpg" alt="זר צבעונים לבנים על שולחן עץ" width="1200" height="801" loading="lazy" />
            <div>
              <h2>תזכורות בעדינות</h2>
              <ul>
                <li><b>לפני שנגמר הזמן:</b> בדיקות והפסק טהרה.</li>
                <li><b>ביום הטבילה:</b> תזכורת, ואפשרות לשלוח לבעל תזכורת להביא מתנה.</li>
                <li><b>בשבת ובחג:</b> הטלפון שותק, והתזכורת מגיעה מראש.</li>
                <li><b>דיסקרטיות:</b> אפשר לבחור נוסח כללי, שלא מגלה במה מדובר.</li>
              </ul>
              <p className="small">באנדרואיד יש גם ווידג׳ט למסך הבית.</p>
            </div>
          </div>
        </section>

        <section className="private">
          <Stars />
          <div className="wrap narrow">
            <h2>מה שאת רושמת נשאר אצלך</h2>
            <p>נתוני המחזור נשמרים במכשיר שלך, ואנחנו לא יכולים לקרוא אותם. אין פרסומות. לחשבון נדרשים רק מייל וסיסמה.</p>
          </div>
        </section>

        <section className="join" id="join">
          <div className="wrap join-in">
            <div className="card">
              <h2>מנוי לאפליקציה</h2>
              <Plans chosen={plan} onChoose={setPlan} />
              <button type="button" className="btn" onClick={() => navigate(`/account?plan=${plan}`)}>להצטרפות</button>
              <p className="small">מנוי אחד לשני מכשירים. מתחדש אוטומטית, ואפשר לבטל בכל עת. <Link to="/terms">תנאי שימוש</Link></p>
            </div>
          </div>
        </section>

        <section className="faq">
          <div className="wrap narrow">
            <h2>שאלות נפוצות</h2>
            {QUESTIONS.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
