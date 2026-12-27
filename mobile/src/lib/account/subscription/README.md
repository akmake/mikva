מקור מצב המנוי. כל מקור מחזיר את אותו ממשק:

- `status(uid)` ← `{ active, expiresAt, manageUrl }`; זורק שגיאה כשלא ניתן לבדוק (ואז נכנסים לפי הבדיקה האחרונה).
- `forget()` ← ביציאה מהחשבון ולפני מחיקתו.
- `purchase` — קיים רק כשאפשר לקנות בתוך האפליקציה: `plans()`, `buy(plan)`, `restore(uid)`.

`store.js` — Google Play דרך RevenueCat. `server.js` — שרת שמתעדכן מתשלום באתר.
