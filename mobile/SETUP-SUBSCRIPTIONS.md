# הפעלת החשבונות והמנויים

כל עוד `mobile/.env` לא מכיל את מפתחות Firebase ומקור מנוי, האפליקציה פתוחה כרגיל, בלי כניסה ובלי תשלום.

**איך זה מחולק:**

| איפה | איך משלמים | צריך |
|---|---|---|
| האתר (`site/`) | חברת סליקה | סעיף 1 + `site/README.md` |
| אייפון | App Store, או באתר | סעיפים 1, 3, 3א + כתובת השרת |
| אנדרואיד | באתר בלבד (אם מוגדרת כתובת שרת), אחרת Google Play | סעיף 1 + כתובת השרת, או סעיפים 2–3 |

את החשבונות פותחים בעצמך. סיסמאות ומפתחות סודיים לא מדביקים בצ׳אט ולא בקוד.

## 1. Firebase (חשבונות)
1. https://console.firebase.google.com ← Add project.
2. Authentication ← Sign-in method ← להפעיל **Email/Password**.
3. Project settings ← Your apps ← להוסיף **Web app**. מהתצורה שמוצגת מעתיקים ל־`mobile/.env`:

| בתצורה של Firebase | ב־`.env` |
|---|---|
| `apiKey` | `VITE_FIREBASE_API_KEY` |
| `authDomain` | `VITE_FIREBASE_AUTH_DOMAIN` |
| `projectId` | `VITE_FIREBASE_PROJECT_ID` |
| `appId` | `VITE_FIREBASE_APP_ID` |

## 2. Google Play Console (גבייה)
1. לפתוח חשבון מפתחת (תשלום חד־פעמי) ופרופיל תשלומים (merchant), אחרת אי אפשר למכור.
2. ליצור אפליקציה עם שם החבילה **`com.mikva.app`**.
3. להעלות לבדיקה פנימית (Internal testing) גרסה חתומה (AAB). בלי זה אי אפשר ליצור מנויים.
   חתימה עוד לא מוגדרת בפרויקט.
4. Monetize ← Subscriptions ← ליצור שניים (המזהים לא ניתנים לשינוי אחר כך):

| Product ID | Base plan | מחיר בישראל |
|---|---|---|
| `tahara_monthly` | `monthly`, מתחדש כל חודש | 12 ₪ |
| `tahara_yearly` | `yearly`, מתחדש כל שנה | 99 ₪ |

   לא להוסיף הצעת ניסיון או מחיר מבצע (אין חינם).
5. Setup ← License testing: להוסיף את המייל שלך, כדי לבדוק רכישה בלי חיוב.

## 3. RevenueCat (ניהול המנויים)
1. https://app.revenuecat.com ← New project ← להוסיף אפליקציית **Play Store** עם `com.mikva.app`.
2. לחבר את Google Play עם קובץ service account לפי ההוראות שלהם. הקובץ סודי: מעלים אותו ל־RevenueCat בלבד.
3. Products: לייבא את שני המנויים.
4. Entitlements: ליצור `premium` ולשייך אליו את שניהם.
5. Offerings: ליצור `default`, לסמן כ־Current, עם החבילה **Monthly** ועם החבילה **Annual**.
6. API keys: להעתיק את המפתח **הציבורי** של Android (מתחיל ב־`goog_`) ל־`VITE_REVENUECAT_ANDROID_KEY`.
   לא את המפתח שמתחיל ב־`sk_`.

## 3א. אייפון (App Store)
**עוד אין בפרויקט אפליקציית אייפון.** כדי לבנות אותה צריך מחשב Mac עם Xcode (או שירות בנייה בענן),
וחשבון Apple Developer (99 דולר לשנה).
1. `npm i @capacitor/ios` ואז `npx cap add ios`.
2. App Store Connect ← שני מנויים (Auto-Renewable). כדי לקבל אותו סכום כמו באתר אחרי עמלה של 15%:
   בערך 14.90 ₪ לחודש ו־119.90 ₪ לשנה. ה־15% דורשים הרשמה ל־App Store Small Business Program.
3. ב־RevenueCat להוסיף אפליקציית **App Store**, ולשייך את שני המוצרים ל־`premium` ולאותו Offering.
   המפתח הציבורי (`appl_`) נכנס ל־`VITE_REVENUECAT_IOS_KEY`.
4. גם `VITE_SUBSCRIPTION_URL` חייב להיות מלא, כדי שמי ששילמה באתר תיכנס.

הכללים של Apple (3.1.3): מי ששילמה באתר רשאית להשתמש, בתנאי שאפשר לקנות גם באפליקציה. בתוך
האפליקציה אסור להפנות לתשלום באתר (חוץ מחנות ארה"ב). מחוץ לאפליקציה מותר.
https://developer.apple.com/app-store/review/guidelines/

## מכירה באתר
האתר והשרת נמצאים ב־`site/` (ראו `site/README.md`). ב־`mobile/.env` ממלאים
`VITE_SUBSCRIPTION_URL=https://<הדומיין>/api/subscription`.

באפליקציה שמופצת ב־Google Play אסור להציג מחיר, כפתור או קישור לתשלום באתר, ולכן היא רק
מאפשרת כניסה. מחוץ לאפליקציה (מייל, פרסום) מותר לספר היכן נרשמים.
https://support.google.com/googleplay/android-developer/answer/10281818
(Google Play Console עדיין נדרש להפצת האפליקציה, ולבדיקה של Google צריך לתת להם חשבון לדוגמה עם מנוי.)

## שני מכשירים לכל חשבון
השרת מאפשר עד שני מכשירים (טלפון או מחשב). במכשיר שלישי מוצג מסך להסרת אחד מהם, ויציאה מהחשבון
מפנה מקום. ההגבלה פועלת רק כשמוגדרת `VITE_SUBSCRIPTION_URL`. נתוני הלוח **לא** מסונכרנים בין
המכשירים. לשינוי המספר: `MAX_DEVICES` ב־`site/server/subscriptions.js`.

## 4. תנאים ופרטיות
שני דפים ציבוריים באינטרנט, והכתובות שלהם ב־`VITE_TERMS_URL` וב־`VITE_PRIVACY_URL`.
Google Play דורש גם דף שבו אפשר לבקש מחיקת חשבון מחוץ לאפליקציה.

## 5. בנייה
    powershell -ExecutionPolicy Bypass -File .\build-apk.ps1

## בדיקה בדפדפן בלי חשבונות אמיתיים (פיתוח בלבד)
בקונסול של הדפדפן: `localStorage.setItem('mikva.gate.mock','1')` (חנות), `'server'` (אתר) או `'both'` (אייפון) ולרענן. לביטול: `removeItem` ולרענן.

## סנכרון בין בני הזוג
פועל כשמוגדרים `VITE_SUBSCRIPTION_URL` והשרת שב־`site/` באוויר (עם MongoDB). כל אחד נכנס לאותו חשבון,
מפעיל ״סנכרון בין המכשירים״ בהגדרות ומקליד את סיסמת החשבון. הנתונים מוצפנים במכשיר; בשרת נשמר רק תוכן נעול.
מתעדכן תוך שניות כשהאפליקציה פתוחה; כשהיא סגורה, בפתיחה הבאה. התזכורות נפרדות לכל מכשיר.

## סיסמה חזקה
האפליקציה והאתר דורשים בהרשמה 8 תווים לפחות, אות גדולה, אות קטנה ומספר. כדי שזה יחול גם על איפוס סיסמה,
להגדיר את אותה מדיניות ב־Firebase Console ← Authentication ← Settings ← Password policy.
