// פניות לשרת, וחשבונות: Firebase כשמוגדר, אחרת חשבונות מדומים לפיתוח.
let configPromise
export const getConfig = () => (configPromise ??= fetch('/api/config').then((r) => {
  if (!r.ok) throw new Error('config')
  return r.json()
}).catch((e) => { configPromise = null; throw e }))

const fail = (code) => { throw Object.assign(new Error(code), { code }) }

function devAuth() {
  const read = () => JSON.parse(localStorage.getItem('dev.accounts') ?? '{"users":{},"current":null}')
  const write = (s) => localStorage.setItem('dev.accounts', JSON.stringify(s))
  let notify = () => {}
  const user = () => { const { current } = read(); return current ? { email: current } : null }
  const set = (change) => { const s = read(); change(s); write(s); notify(user()) }
  return {
    onUser(callback) { notify = callback; callback(user()); return () => {} },
    token: async () => `dev:${read().current}`,
    async signIn(email, password) { if (read().users[email] !== password) fail('auth/invalid-credential'); set((s) => { s.current = email }) },
    async signUp(email, password) { if (read().users[email]) fail('auth/email-already-in-use'); set((s) => { s.users[email] = password; s.current = email }) },
    async resetPassword() {},
    async signOut() { set((s) => { s.current = null }) },
    async reauthenticate(password) { const { users, current } = read(); if (users[current] !== password) fail('auth/invalid-credential') },
    async deleteUser() { set((s) => { delete s.users[s.current]; s.current = null }) },
  }
}

async function firebaseAuth(config) {
  const [{ initializeApp }, fa] = await Promise.all([import('firebase/app'), import('firebase/auth')])
  const auth = fa.getAuth(initializeApp(config))
  auth.languageCode = 'he'
  return {
    onUser: (callback) => fa.onAuthStateChanged(auth, (u) => callback(u && { email: u.email })),
    token: () => auth.currentUser.getIdToken(),
    signIn: (email, password) => fa.signInWithEmailAndPassword(auth, email, password),
    signUp: (email, password) => fa.createUserWithEmailAndPassword(auth, email, password),
    resetPassword: (email) => fa.sendPasswordResetEmail(auth, email),
    signOut: () => fa.signOut(auth),
    async reauthenticate(password) {
      await fa.reauthenticateWithCredential(auth.currentUser, fa.EmailAuthProvider.credential(auth.currentUser.email, password))
      await auth.currentUser.getIdToken(true) // אסימון חדש, שמעיד על כניסה טרייה
    },
    deleteUser: () => fa.deleteUser(auth.currentUser),
  }
}

let authPromise
export const getAuthClient = () => (authPromise ??= getConfig().then((c) => (c.firebase ? firebaseAuth(c.firebase) : devAuth())))

export async function call(path, { method = 'GET', body } = {}) {
  const auth = await getAuthClient()
  let res
  try {
    res = await fetch(path, {
      method,
      headers: { Authorization: `Bearer ${await auth.token()}`, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('אין חיבור לשרת. בדקי את האינטרנט ונסי שוב.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'משהו לא הצליח. נסי שוב.')
  return data
}

const MESSAGES = {
  'auth/invalid-credential': 'המייל או הסיסמה לא נכונים.',
  'auth/wrong-password': 'הסיסמה לא נכונה.',
  'auth/email-already-in-use': 'כבר יש חשבון עם המייל הזה. אפשר להיכנס אליו.',
  'auth/invalid-email': 'כתובת המייל לא תקינה.',
  'auth/weak-password': 'הסיסמה חלשה מדי. לפחות 8 תווים, עם אות גדולה ואות קטנה באנגלית ומספר.',
  'auth/too-many-requests': 'יותר מדי ניסיונות. נסי שוב מאוחר יותר.',
  'auth/network-request-failed': 'אין חיבור לאינטרנט.',
}
export const messageOf = (e) => MESSAGES[e?.code] ?? (/[֐-׿]/.test(e?.message) ? e.message : 'משהו לא הצליח. נסי שוב.')
