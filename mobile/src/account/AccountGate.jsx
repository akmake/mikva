import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Preferences } from '@capacitor/preferences'
import { gateEnabled, inAndroidApp, PACKAGE_ID, source } from '../lib/account/config'
import { cachedAccess, decideAccess } from '../lib/account/access'
import { createServices } from '../lib/account/services'
import AuthScreen from './AuthScreen'
import Paywall from './Paywall'
import '../styles/account.css'

// שער הכניסה: בלי חשבון ומנוי פעיל לא נכנסים. כשאין מפתחות, השער כבוי לגמרי.
// יציאה מהחשבון או סיום מנוי לא מוחקים שום נתון מהמכשיר.

const CACHE = 'mikva.account.v1' // בדיקת המנוי האחרונה, לשימוש בלי רשת
const Ctx = createContext({ enabled: false })
export const useAccount = () => useContext(Ctx)

const readCache = async () => {
  try { return JSON.parse((await Preferences.get({ key: CACHE })).value) } catch { return null }
}

function Gate({ children }) {
  const [stage, setStage] = useState('loading') // loading | auth | paywall | open
  const [user, setUser] = useState(null)
  const [info, setInfo] = useState(null)
  const services = useRef(null)
  const current = useRef(null)
  const [canPurchase, setCanPurchase] = useState(false)

  // תשובה ממקור המנוי: שומרים ומחליטים
  const apply = useCallback(async (next, uid) => {
    const online = navigator.onLine
    const cache = await readCache()
    if (next && (next.active || online)) {
      await Preferences.set({ key: CACHE, value: JSON.stringify({ uid, active: next.active, expiresAt: next.expiresAt, verifiedAt: Date.now() }) })
    }
    if (current.current?.uid !== uid) return
    setInfo(next)
    setStage(decideAccess({ info: next, online, cache, uid }) ? 'open' : 'paywall')
  }, [])

  const verify = useCallback(async () => {
    const uid = current.current?.uid
    if (!uid) return
    let next = null
    try { next = await services.current.subscription.status(uid) } catch (e) { console.warn('subscription check failed', e?.code ?? e) }
    await apply(next, uid)
  }, [apply])

  useEffect(() => {
    let off
    let gone = false
    ;(async () => {
      // מנויה שכבר נבדקה נכנסת מייד, והבדיקה ממשיכה ברקע
      if (cachedAccess(await readCache())) setStage('open')
      const s = await createServices()
      if (gone) return
      services.current = s
      setCanPurchase(Boolean(s.subscription.purchase))
      off = s.onUser((u) => {
        current.current = u
        setUser(u)
        if (!u) { setInfo(null); setStage('auth'); return }
        setStage((st) => (st === 'open' ? st : 'loading'))
        verify()
      })
    })().catch((e) => { console.error('account', e); setStage((st) => (st === 'open' ? st : 'auth')) })

    const onShow = () => { if (document.visibilityState === 'visible' && current.current) verify() }
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('online', onShow)
    return () => {
      gone = true
      off?.()
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('online', onShow)
    }
  }, [verify])

  const forget = () => Preferences.remove({ key: CACHE })

  const account = {
    enabled: true,
    email: user?.email,
    info,
    canPurchase,
    // מנוי מהאתר: באפליקציית אנדרואיד אסור לקשר לדף שמוביל לתשלום (מדיניות Google Play)
    manageUrl: source === 'server'
      ? (inAndroidApp ? null : info?.manageUrl)
      : info?.manageUrl || `https://play.google.com/store/account/subscriptions?package=${PACKAGE_ID}`,
    recheck: verify,
    signIn: (e, p) => services.current.signIn(e, p),
    signUp: (e, p) => services.current.signUp(e, p),
    resetPassword: (e) => services.current.resetPassword(e),
    plans: () => services.current.subscription.purchase.plans(),
    async purchase(plan) {
      const next = await services.current.subscription.purchase.buy(plan)
      if (next) await apply(next, current.current.uid)
      return next
    },
    async restore() {
      const next = await services.current.subscription.purchase.restore(current.current.uid)
      await apply(next, current.current.uid)
      return next
    },
    async signOut() {
      await forget()
      await services.current.signOut()
    },
    async deleteAccount(password) {
      await services.current.deleteAccount(password)
      await forget()
    },
  }

  return (
    <Ctx.Provider value={account}>
      {stage === 'open' && children}
      {stage === 'loading' && <div className="ac ac-wait" dir="rtl"><p>רגע…</p></div>}
      {stage === 'auth' && <AuthScreen />}
      {stage === 'paywall' && <Paywall />}
    </Ctx.Provider>
  )
}

export default function AccountGate({ children }) {
  return gateEnabled ? <Gate>{children}</Gate> : children
}
