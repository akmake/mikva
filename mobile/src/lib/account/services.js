// חשבונות: Firebase Authentication. מצב המנוי: ממקור אחד מאחורי ממשק קטן (subscription/).
// הספריות נטענות רק כשהשער פועל. ממכשיר יוצאים רק המייל, מזהה החשבון ונתוני הרכישה.
import { firebaseConfig, mock, source } from './config'

export async function createServices() {
  if (import.meta.env.DEV && mock) return (await import('./mock.js')).createMock(source)

  const [{ initializeApp }, fa] = await Promise.all([import('firebase/app'), import('firebase/auth')])
  const auth = fa.initializeAuth(initializeApp(firebaseConfig), { persistence: fa.indexedDBLocalPersistence })
  auth.languageCode = 'he'

  const server = source !== 'store'
    && (await import('./subscription/server.js')).createServerSubscription((fresh) => auth.currentUser.getIdToken(fresh))
  const store = source !== 'server' && await (await import('./subscription/store.js')).createStoreSubscription()
  const subscription = source === 'both'
    ? (await import('./subscription/combined.js')).combineSubscriptions(server, store)
    : server || store

  return {
    subscription,
    onUser: (callback) => fa.onAuthStateChanged(auth, (u) => callback(u && { uid: u.uid, email: u.email })),
    signIn: (email, password) => fa.signInWithEmailAndPassword(auth, email, password),
    signUp: (email, password) => fa.createUserWithEmailAndPassword(auth, email, password),
    resetPassword: (email) => fa.sendPasswordResetEmail(auth, email),
    async signOut() {
      await subscription.forget()
      await fa.signOut(auth)
    },
    getToken: () => auth.currentUser.getIdToken(),
    async verifyPassword(password) {
      const user = auth.currentUser
      await fa.reauthenticateWithCredential(user, fa.EmailAuthProvider.credential(user.email, password))
    },
    // Firebase דורש כניסה טרייה לפני מחיקה, ולכן מבקשים שוב את הסיסמה
    async deleteAccount(password) {
      const user = auth.currentUser
      await fa.reauthenticateWithCredential(user, fa.EmailAuthProvider.credential(user.email, password))
      await subscription.remove?.() // ביטול החיוב ומחיקה בשרת; אם נכשל, החשבון לא נמחק
      await subscription.forget()
      await fa.deleteUser(user)
    },
  }
}
