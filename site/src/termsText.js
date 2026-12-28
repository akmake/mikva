// תנאי השימוש, מקור אחד לאתר (/terms) ולאפליקציה (הגדרות ← תנאי שימוש).
// לפני עלייה לאוויר: למלא את BUSINESS (ב־privacyText.js) ולתת לעורך דין לעבור.
import { BUSINESS } from './privacyText.js'

export const TERMS_UPDATED = '28.12.2026'

const HE = ({ name, id, address, email }) => ({
  title: 'תנאי שימוש',
  updated: `עודכן ב־${TERMS_UPDATED}`,
  sections: [
    ['מי אנחנו', [`השירות ״טהרה״ מופעל על ידי ${name}, ${id}, ${address}. לפניות: ${email}.`]],
    ['השירות', [
      'לוח עזר לטהרת המשפחה, תזכורות, ומידע על מקוואות ועל כתובות לשאלת רב.',
      'השימוש בתנאים אלה מהווה הסכמה להם. השירות מיועד לבוגרים.',
    ]],
    ['לא פסיקת הלכה', [
      'האפליקציה היא כלי עזר בלבד. היא אינה פוסקת הלכה ואינה מחליפה שאלת רב או מדריכת כלות. בכל ספק יש לשאול רב.',
      'החישובים והזמנים עלולים להיות שגויים, למשל בגלל רישום שגוי, מיקום לא מדויק או תקלה. באחריותכם לבדוק אותם לפני שמסתמכים עליהם.',
      'אין באפליקציה ייעוץ רפואי, והיא לא אמצעי למניעת היריון או לתכנון משפחה.',
    ]],
    ['מקוואות ורבנים', [
      'פרטי המקוואות נאספו ממקורות פומביים וממשתמשים, ועלולים להיות לא מעודכנים. כדאי לברר טלפונית לפני שמגיעים. הופעה ברשימה אינה המלצה או אחריות להכשר.',
      `בקשה לתקן או להסיר פרט שלכם: ${email}. נטפל בה בהקדם.`,
    ]],
    ['מנוי ותשלום', [
      'השימוש במנוי חודשי או שנתי, במחיר המוצג בזמן ההצטרפות, כולל מע״מ ככל שהוא חל.',
      'המנוי מתחדש אוטומטית בסוף כל תקופה, ומחויב שוב, עד לביטול.',
      'שינוי מחיר יפורסם מראש ולא יחול על תקופה ששולמה.',
      'קוד קופון נותן את ההטבה שפורסמה איתו, פעם אחת לחשבון, בלי חיוב ובלי חידוש.',
    ]],
    ['ביטול והחזר', [
      'אפשר לבטל בכל עת: בדף ״המנוי שלי״ באתר, או בהודעה למייל הפניות או לכתובת העסק. אחרי הביטול אין חיובים חדשים.',
      'בתוך 14 יום מההצטרפות, או מקבלת מסמך פרטי העסקה (המאוחר מביניהם), אפשר לבטל את העסקה לפי חוק הגנת הצרכן. דמי ביטול, אם ייגבו, לא יעלו על 5% ממחיר העסקה או 100 ₪, הנמוך מביניהם.',
      'אנשים עם מוגבלות, בני 65 ומעלה ועולים חדשים יכולים לבטל בתוך ארבעה חודשים, בתנאים שקבועים בחוק.',
      'ביטול אחרי התקופה הזאת עוצר את החידוש, והגישה נשארת עד סוף התקופה ששולמה. החזר על תקופה שלא נוצלה יינתן ככל שהחוק מזכה בו.',
      'מנוי שנרכש ב־Google Play או ב־App Store מבוטל ומוחזר דרך החנות, לפי התנאים שלה. אין בכך כדי לגרוע מזכויות לפי החוק.',
    ]],
    ['החשבון והנתונים', [
      'צריך לשמור על הסיסמה. מנוי אחד הוא לזוג ולשני מכשירים.',
      'נתוני הלוח נשמרים בטלפון. כדאי לגבות: אם המכשיר אבד ואין גיבוי, או שסיסמת הגיבוי נשכחה, אי אפשר לשחזר.',
      'אפשר למחוק את החשבון בכל עת, באפליקציה או באתר.',
    ]],
    ['שימוש מותר', [
      'אין להעתיק את השירות או את המאגרים שבו, לפרוץ אותו, להעמיס עליו או להשתמש בו שלא כדין.',
      'העיצוב, הטקסטים והקוד שלנו מוגנים. רכיבים של אחרים מפורטים במסך הרישיונות.',
    ]],
    ['אחריות', [
      'השירות ניתן כמות שהוא, ואיננו מתחייבים שיפעל בלי הפסקות או טעויות. ככל שהחוק מתיר, לא נהיה אחראים לנזק עקיף שנובע מהסתמכות על השירות.',
      'אין בתנאים אלה כדי לגרוע מזכויות צרכן או מאחריות שאי אפשר לוותר עליהן לפי החוק.',
    ]],
    ['דין ושינויים', [
      'על התנאים חל הדין הישראלי, והסמכות לבתי המשפט בישראל.',
      'שינויים יפורסמו כאן עם תאריך העדכון. על שינוי מהותי נודיע מראש.',
    ]],
  ],
})

const EN = ({ name, id, address, email }) => ({
  title: 'Terms of Use',
  updated: `Last updated ${TERMS_UPDATED}`,
  sections: [
    ['Who we are', [`The “Tahara” service is run by ${name}, ${id}, ${address}. Contact: ${email}.`]],
    ['The service', [
      'A family purity calendar, reminders, and information about mikvaot and rabbis to ask.',
      'Using the service means you accept these terms. It is meant for adults.',
    ]],
    ['Not a halachic ruling', [
      'The app is only an aid. It does not rule on halacha and does not replace asking a rabbi or a kallah teacher. In any doubt, ask a rav.',
      'Calculations and times may be wrong, for example because of a wrong record, an inaccurate location or a fault. Check them before relying on them.',
      'The app gives no medical advice and is not a method of contraception or family planning.',
    ]],
    ['Mikvaot and rabbis', [
      'Mikveh details come from public sources and users and may be out of date. Call before you go. A listing is not a recommendation or a guarantee of supervision.',
      `To correct or remove a detail about you: ${email}. We will handle it promptly.`,
    ]],
    ['Subscription and payment', [
      'Access is by monthly or annual subscription at the price shown when you join, including VAT where it applies.',
      'The subscription renews automatically and is charged again at the end of each period until cancelled.',
      'A price change is announced in advance and does not apply to a period already paid.',
      'A coupon code gives the benefit published with it, once per account, with no charge and no renewal.',
    ]],
    ['Cancelling and refunds', [
      'You may cancel at any time: on the “My subscription” page of the website, or by writing to the contact email or business address. No new charges follow a cancellation.',
      'Within 14 days of joining, or of receiving the written transaction details (whichever is later), you may cancel the transaction under the Israeli Consumer Protection Law. A cancellation fee, if charged, is at most 5% of the price or ILS 100, whichever is lower.',
      'People with disabilities, people aged 65 or over and new immigrants may cancel within four months, on the conditions set by law.',
      'Cancelling after that period stops renewal, and access lasts until the end of the paid period. A refund for unused time is given where the law entitles you to it.',
      'A subscription bought on Google Play or the App Store is cancelled and refunded through the store, under its terms. This does not limit your statutory rights.',
    ]],
    ['Account and data', [
      'Keep your password safe. One subscription is for a couple and two devices.',
      'Calendar data is stored on your phone. Back it up: if the device is lost with no backup, or the backup password is forgotten, it cannot be recovered.',
      'You can delete your account at any time, in the app or on the website.',
    ]],
    ['Acceptable use', [
      'Do not copy the service or its databases, break into it, overload it or use it unlawfully.',
      'Our design, texts and code are protected. Third party components are listed on the licences screen.',
    ]],
    ['Liability', [
      'The service is provided as is, without a promise of uninterrupted or error free operation. As far as the law allows, we are not liable for indirect damage from relying on it.',
      'Nothing here limits consumer rights or liability that cannot be waived by law.',
    ]],
    ['Law and changes', [
      'Israeli law applies, and the courts of Israel have jurisdiction.',
      'Changes are published here with the update date. We give advance notice of a material change.',
    ]],
  ],
})

export function termsOfUse(lang, { email = '' } = {}) {
  const en = lang === 'en'
  const blank = en
    ? { name: '[business name]', id: '[business number]', address: '[address]', email: '[contact email]' }
    : { name: '[שם העסק]', id: '[מספר עוסק]', address: '[כתובת]', email: '[מייל לפניות]' }
  const filled = Object.fromEntries(Object.entries({ ...BUSINESS, email }).filter(([, v]) => v))
  return (en ? EN : HE)({ ...blank, ...filled })
}

// הצהרת נגישות: אומרת רק מה שנכון. עוד לא נעשתה בדיקה מקצועית.
export function accessibilityStatement(lang, { email = '' } = {}) {
  if (lang === 'en') return {
    title: 'Accessibility',
    updated: `Last updated ${TERMS_UPDATED}`,
    sections: [
      ['Where we are', ['We want everyone to be able to use the service. A professional audit against Israeli Standard 5568 has not been done yet, so some parts may not be accessible.']],
      ['What is there', [
        'Hebrew (right to left) and English, zooming on the website, labelled fields and error messages in text.',
        'The map is a visual view. Mikvaot can also be found in the list and by search.',
      ]],
      ['Ran into a problem?', [`Write to ${email || '[contact email]'}. We will try to fix it, and can give you the information another way.`]],
    ],
  }
  return {
    title: 'נגישות',
    updated: `עודכן ב־${TERMS_UPDATED}`,
    sections: [
      ['המצב היום', ['אנחנו רוצים שכל אחת ואחד יוכלו להשתמש בשירות. עדיין לא נעשתה בדיקת נגישות מקצועית לפי תקן ישראלי 5568, ולכן ייתכנו חלקים לא נגישים.']],
      ['מה קיים', [
        'עברית מימין לשמאל ואנגלית, אפשרות להגדיל את התצוגה באתר, שדות עם תוויות, והודעות שגיאה בטקסט.',
        'המפה היא תצוגה חזותית. את המקוואות אפשר למצוא גם ברשימה ובחיפוש.',
      ]],
      ['נתקלתם בקושי?', [`כתבו אל ${email || '[מייל לפניות]'}. נשתדל לתקן, ואפשר לקבל את המידע גם בדרך אחרת.`]],
    ],
  }
}
