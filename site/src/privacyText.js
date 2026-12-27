// מדיניות הפרטיות, מקור אחד לאתר (/privacy) ולאפליקציה (הגדרות ← מדיניות פרטיות).
// כל משפט כאן צריך להיות נכון לפי הקוד. כשמשתנה מה שנאסף או נשלח — לעדכן כאן.
// לפני עלייה לאוויר: למלא את BUSINESS ולתת לעורך דין לעבור.

export const BUSINESS = { name: '', id: '', address: '' }
export const UPDATED = '27.12.2026'

const HE = ({ name, id, address, email }) => ({
  title: 'מדיניות פרטיות',
  updated: `עודכן ב־${UPDATED}`,
  sections: [
    ['בקצרה', [
      'תאריכי המחזור והרשומות נשמרים בטלפון. איננו יכולים לקרוא אותם.',
      'אין פרסומות, אין כלי מעקב או ניתוח שימוש, ואיננו מוכרים או משכירים מידע.',
      'כדי לנהל חשבון ומנוי נשמרים אצלנו כתובת מייל ופרטי המנוי, כמפורט כאן.',
    ]],
    ['מי אחראי למידע', [
      `בעל השליטה במאגר: ${name}, ${id}, ${address}.`,
      `לפניות בנושא פרטיות: ${email}.`,
    ]],
    ['האם חייבים למסור מידע', [
      'אין חובה חוקית למסור מידע, והמסירה תלויה ברצון ובהסכמה.',
      'בלי מייל וסיסמה אי אפשר לפתוח חשבון ולהשתמש במנוי. בלי שם מלא וטלפון אי אפשר לשלם באתר. כל השאר לפי בחירה.',
    ]],
    ['מה נשאר בטלפון', [
      'ראיות, בדיקות, הפסק טהרה, טבילה, חישובי וסתות, הגדרות, תזכורות, קוד הנעילה ופרטי הרב שהזוג רגיל לשאול. המידע הזה לא נשלח אלינו.',
      'האפליקציה לא נכללת בגיבוי האוטומטי לענן של אנדרואיד. בהעברה ישירה מטלפון לטלפון הנתונים יכולים לעבור.',
      'הסרת האפליקציה או ניקוי האחסון שלה מוחקים את המידע מהטלפון.',
    ]],
    ['מה נשמר אצלנו ולשם מה', [
      'כתובת המייל ומזהה החשבון: לכניסה לחשבון ולפניות בענייני המנוי.',
      'תוכנית, תאריכי תוקף, מספרי הזמנות ועסקאות וקוד קופון ששומש: לניהול המנוי, לחיוב ולעמידה בדרישות החוק.',
      'לכל מכשיר מחובר (עד שניים): מזהה אקראי, סוג המכשיר ומועד השימוש האחרון: כדי להגביל את מספר המכשירים.',
      'כתובת IP נקלטת בשרת ואצל ספק האחסון: לאבטחה ולמניעת שימוש לרעה.',
      'הסיסמה מנוהלת על ידי Google Firebase בצורה מוצפנת. איננו רואים אותה.',
    ]],
    ['תשלום', [
      'השם המלא והטלפון מועברים לחברת הסליקה לביצוע התשלום ואינם נשמרים אצלנו. פרטי כרטיס אשראי לא מגיעים אלינו.',
      'ברכישה בתוך האפליקציה התשלום נעשה ב־Google Play או ב־Apple, וחברת RevenueCat מקבלת את מזהה החשבון ופרטי הרכישה כדי לאמת את המנוי.',
    ]],
    ['אפשרויות שמופעלות רק לפי בחירה', [
      'גיבוי לקובץ: קובץ מוצפן בסיסמה שנבחרה, ונשמר היכן שמחליטים.',
      'גיבוי ל־Google Drive: קובץ מוצפן בתיקייה של האפליקציה בחשבון ה־Drive שלכם. האפליקציה לא רואה קבצים אחרים בדרייב, ולנו אין גישה לקובץ.',
      'סנכרון בין שני המכשירים: הנתונים מוצפנים בטלפון במפתח שנגזר מסיסמת החשבון, ובשרת שלנו נשמר רק התוכן המוצפן. אפשר להפסיק ולמחוק אותו בכל רגע.',
      'שעון חכם: מצב היום, הזמנים, תאריכי החשש וליל הטבילה, ורישומי הבדיקות והראיות עוברים בין הטלפון לשעון דרך שירותי Wear OS של Google. קוד הנעילה של הטלפון לא חל על השעון.',
      'תזכורות ווידג׳ט מוצגים על מסך הטלפון. ״מצב דיסקרטי״ מציג בהם נוסח כללי.',
    ]],
    ['מיקום ושירותים חיצוניים', [
      'המיקום, אם אושר, משמש בתוך המכשיר לחישוב זמנים ולמציאת מקווה קרוב, ואינו נשלח אלינו.',
      'חיפוש כתובת שולח את הטקסט שהוקלד (ואת כתובת ה־IP) לשירות המפות OpenStreetMap.',
      'לחיצה על ניווט, וואטסאפ, חיוג או יומן פותחת שירות חיצוני, ואז חלה המדיניות שלו.',
    ]],
    ['פניות והצעות', [
      'מה שנכתב בטופס פנייה או הצעה משמש למענה ולעדכון המאגר. פרטי רב או מקווה שמציעים להוסיף עשויים להתפרסם אחרי בדיקה, ולכן יש לשלוח רק פרטים שמותר לפרסם.',
    ]],
    ['למי המידע מגיע', [
      'ספקים שמפעילים את השירות: Google (חשבונות, Drive, שעון, חנות), Apple, RevenueCat, חברת הסליקה, וספקי האחסון ומסד הנתונים. חלקם שומרים מידע מחוץ לישראל.',
      'מעבר לכך נמסור מידע רק אם החוק מחייב, למשל לפי צו של בית משפט.',
    ]],
    ['מידע רגיש', [
      'מידע על מחזור, בריאות וחיי משפחה הוא מידע רגיש במיוחד לפי החוק. לכן הוא נשאר בטלפון, ויוצא ממנו רק כשהוא מוצפן ורק אם הופעלה אפשרות כזו.',
    ]],
    ['אבטחה', [
      'התקשורת מוצפנת (HTTPS), והגיבוי והסנכרון מוצפנים ב־AES-256. אין אבטחה מושלמת.',
      'אם הסיסמה נשכחה, אי אפשר לשחזר תוכן מוצפן, גם לא על ידינו.',
    ]],
    ['כמה זמן נשמר', [
      'פרטי החשבון והמנוי נשמרים עד מחיקת החשבון. רישומי עסקאות נשמרים אצל חברת הסליקה והחנויות לפי דרישות החוק. התוכן המוצפן של הסנכרון נשמר עד להפסקתו בשני המכשירים או למחיקת החשבון.',
    ]],
    ['הזכויות שלכם', [
      `אפשר לבקש לעיין במידע שנשמר אצלנו, לתקן אותו או למחוק אותו, בפנייה אל ${email}.`,
      'את החשבון אפשר למחוק גם לבד, בתוך האפליקציה או בדף ״מחיקת חשבון״ באתר. אפשר גם לפנות לרשות להגנת הפרטיות.',
    ]],
    ['גיל ושינויים', [
      'השירות מיועד לבוגרים ולא לילדים.',
      'שינויים במדיניות יפורסמו כאן עם תאריך העדכון.',
    ]],
  ],
})

const EN = ({ name, id, address, email }) => ({
  title: 'Privacy Policy',
  updated: `Last updated ${UPDATED}`,
  sections: [
    ['In short', [
      'Your cycle dates and records are stored on your phone. We cannot read them.',
      'No ads, no tracking or analytics tools, and we do not sell or rent information.',
      'To run your account and subscription we keep an email address and subscription details, as described here.',
    ]],
    ['Who is responsible', [
      `Database controller: ${name}, ${id}, ${address}.`,
      `Privacy requests: ${email}.`,
    ]],
    ['Do you have to provide information', [
      'There is no legal duty to provide information; it is up to you and your consent.',
      'Without an email and password you cannot open an account or use the subscription. Without a full name and phone number you cannot pay on the website. Everything else is optional.',
    ]],
    ['What stays on the phone', [
      "Sightings, checks, hefsek taharah, immersion, veset calculations, settings, reminders, the lock code and your rabbi's details. This is not sent to us.",
      "The app is excluded from Android's automatic cloud backup. A direct phone-to-phone transfer may move the data.",
      "Uninstalling the app or clearing its storage deletes it from the phone.",
    ]],
    ['What we keep, and why', [
      'Email address and account ID: to sign in and to contact you about the subscription.',
      'Plan, validity dates, order and transaction numbers and a used coupon code: to manage the subscription, billing and legal obligations.',
      'For each connected device (up to two): a random ID, device type and last use: to limit the number of devices.',
      'IP addresses are processed by the server and hosting provider: for security and abuse prevention.',
      'Passwords are handled by Google Firebase in protected form. We never see them.',
    ]],
    ['Payment', [
      'Your full name and phone number are passed to the payment company to process the payment and are not kept by us. Card details never reach us.',
      'In-app purchases are handled by Google Play or Apple, and RevenueCat receives the account ID and purchase details to verify the subscription.',
    ]],
    ['Optional features, only if you turn them on', [
      'File backup: a file encrypted with a password you choose, saved where you decide.',
      "Google Drive backup: an encrypted file in the app's own folder in your Drive. The app cannot see your other files, and we have no access to the file.",
      'Sync between two devices: data is encrypted on the phone with a key derived from your account password, and our server stores only the encrypted content. You can stop and delete it at any time.',
      "Smart watch: today's status, times, concern and mikveh dates, and check and sighting records pass between phone and watch through Google's Wear OS services. The phone's lock code does not apply to the watch.",
      'Reminders and the widget appear on your phone screen. Discreet mode uses general wording there.',
    ]],
    ['Location and outside services', [
      'Location, if you allow it, is used on the device for halachic times and the nearest mikveh, and is not sent to us.',
      'Address search sends the text you type (and your IP address) to the OpenStreetMap map service.',
      "Navigation, WhatsApp, phone and calendar buttons open outside services, which have their own policies.",
    ]],
    ['Messages and suggestions', [
      'What you write in a contact or suggestion form is used to answer you and update our listings. Details of a rabbi or mikveh you suggest may be published after review, so send only details that may be published.',
    ]],
    ['Who receives information', [
      'Providers that run the service: Google (accounts, Drive, watch, store), Apple, RevenueCat, the payment company, and hosting and database providers. Some store data outside Israel.',
      'Otherwise we disclose information only when the law requires it, for example under a court order.',
    ]],
    ['Sensitive information', [
      'Information about cycles, health and family life is especially sensitive under the law. That is why it stays on your phone and leaves it only encrypted, and only if you turn such a feature on.',
    ]],
    ['Security', [
      'Connections are encrypted (HTTPS), and backup and sync use AES-256. No security is perfect.',
      'If you forget your password, encrypted content cannot be recovered, not even by us.',
    ]],
    ['How long it is kept', [
      'Account and subscription details are kept until the account is deleted. Transaction records are kept by the payment company and app stores as the law requires. Encrypted sync content is kept until you stop sync on both devices or delete the account.',
    ]],
    ['Your rights', [
      `You may ask to see, correct or delete the information we hold by writing to ${email}.`,
      'You can also delete your account yourself, in the app or on the website. You may also contact the Israeli Privacy Protection Authority.',
    ]],
    ['Age and changes', [
      'The service is meant for adults, not children.',
      'Changes to this policy will be published here with the update date.',
    ]],
  ],
})

export function privacyPolicy(lang, { email = '' } = {}) {
  const en = lang === 'en'
  const blank = en
    ? { name: '[business name]', id: '[business number]', address: '[address]', email: '[contact email]' }
    : { name: '[שם העסק]', id: '[מספר עוסק]', address: '[כתובת]', email: '[מייל לפניות]' }
  const filled = Object.fromEntries(Object.entries({ ...BUSINESS, email }).filter(([, v]) => v))
  return (en ? EN : HE)({ ...blank, ...filled })
}
