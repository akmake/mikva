מקור מצב המנוי. כל מקור מחזיר את אותו ממשק:

- `status(uid)` ← `{ active, expiresAt, manageUrl }`; זורק שגיאה כשלא ניתן לבדוק (ואז נכנסים לפי הבדיקה האחרונה).
- `forget()` ← ביציאה מהחשבון ולפני מחיקתו.
- `purchase` — קיים רק כשאפשר לקנות בתוך האפליקציה: `plans()`, `buy(plan)`, `restore(uid)`.

- `remove` — קיים במקור שרת: מבטל חיוב ומוחק נתונים כשמוחקים חשבון.

`store.js` — App Store / Google Play דרך RevenueCat. `server.js` — השרת של האתר. `combined.js` — שניהם (אייפון).
