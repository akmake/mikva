# הפעלת החשבונות והמנויים

כל עוד `mobile/.env` לא מכיל את מפתחות Firebase ומקור מנוי, האפליקציה פתוחה כרגיל, בלי כניסה ובלי תשלום.

**עוד לא הוחלט איפה מוכרים את המנוי.** סעיף 1 נדרש בשני המקרים. סעיפים 2–3 רק אם מוכרים בחנות.
אם מוכרים באתר, ראו "מכירה באתר" למטה.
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
| `tahara_monthly` | `monthly`, מתחדש כל חודש | 29 ₪ |
| `tahara_yearly` | `yearly`, מתחדש כל שנה | 250 ₪ |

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

## מכירה באתר (במקום סעיפים 2–3)
צריך אתר עם סליקה, ושרת שרושם מי שילמה. עדיין לא נבנו.
האפליקציה מוכנה לזה: ממלאים `VITE_SUBSCRIPTION_URL` בכתובת שעונה על
`GET` עם `Authorization: Bearer <Firebase ID token>` ומחזירה
`{ "active": true, "expiresAt": "2027-01-31T00:00:00Z", "manageUrl": "https://…" }`.
השרת מאמת את ה־token עם Firebase Admin, ומאפשר CORS מ־`https://localhost` (זו כתובת האפליקציה).

באפליקציה שמופצת ב־Google Play אסור להציג מחיר, כפתור או קישור לתשלום באתר, ולכן היא רק
מאפשרת כניסה. מחוץ לאפליקציה (מייל, פרסום) מותר לספר היכן נרשמים.
https://support.google.com/googleplay/android-developer/answer/10281818
(Google Play Console עדיין נדרש להפצת האפליקציה, ולבדיקה של Google צריך לתת להם חשבון לדוגמה עם מנוי.)

## 4. תנאים ופרטיות
שני דפים ציבוריים באינטרנט, והכתובות שלהם ב־`VITE_TERMS_URL` וב־`VITE_PRIVACY_URL`.
Google Play דורש גם דף שבו אפשר לבקש מחיקת חשבון מחוץ לאפליקציה.

## 5. בנייה
    powershell -ExecutionPolicy Bypass -File .\build-apk.ps1

## בדיקה בדפדפן בלי חשבונות אמיתיים (פיתוח בלבד)
בקונסול של הדפדפן: `localStorage.setItem('mikva.gate.mock','1')` (חנות) או `'server'` (אתר) ולרענן. לביטול: `removeItem` ולרענן.
