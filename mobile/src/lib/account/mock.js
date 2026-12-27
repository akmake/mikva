// תחליף לחשבונות ולחנות, לבדיקת המסכים בדפדפן בזמן פיתוח בלבד.
const KEY = 'mikva.mock.account'
const read = () => JSON.parse(localStorage.getItem(KEY) ?? '{"users":{},"current":null,"subscribed":{}}')
const write = (s) => localStorage.setItem(KEY, JSON.stringify(s))
const fail = (code) => { throw Object.assign(new Error(code), { code }) }

export function createMock(source) {
  let notify = () => {}
  const user = () => { const { current } = read(); return current && { uid: current, email: current } }
  const set = (change) => { const s = read(); change(s); write(s) }
  const offline = () => localStorage.getItem('mikva.mock.offline') === '1'
  const info = (uid) => {
    if (offline()) fail('network')
    return { active: Boolean(read().subscribed[uid]), expiresAt: read().subscribed[uid] ?? null, manageUrl: null }
  }
  const subscription = {
    async status(uid) { return info(uid) },
    async forget() {},
    purchase: source === 'server' ? undefined : {
      async plans() {
        if (offline()) fail('network')
        return { monthly: { pkg: 'monthly', price: '₪29.00', amount: 29 }, annual: { pkg: 'annual', price: '₪250.00', amount: 250 } }
      },
      async buy(plan) {
        const { current } = read()
        set((s) => { s.subscribed[current] = new Date(Date.now() + (plan.pkg === 'annual' ? 365 : 30) * 86400000).toISOString() })
        return info(current)
      },
      async restore(uid) { return info(uid) },
    },
  }
  return {
    subscription,
    onUser(callback) { notify = callback; callback(user()); return () => {} },
    async signIn(email, password) {
      if (read().users[email] !== password) fail('auth/invalid-credential')
      set((s) => { s.current = email }); notify(user())
    },
    async signUp(email, password) {
      if (read().users[email]) fail('auth/email-already-in-use')
      set((s) => { s.users[email] = password; s.current = email }); notify(user())
    },
    async resetPassword() {},
    async signOut() { set((s) => { s.current = null }); notify(null) },
    async deleteAccount(password) {
      const { current, users } = read()
      if (users[current] !== password) fail('auth/invalid-credential')
      set((s) => { delete s.users[current]; delete s.subscribed[current]; s.current = null }); notify(null)
    },
  }
}
