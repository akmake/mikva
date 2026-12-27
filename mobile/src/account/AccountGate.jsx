import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Preferences } from '@capacitor/preferences'
import { gateEnabled, inNativeApp, source, storeManageUrl } from '../lib/account/config'
import { cachedAccess, decideAccess } from '../lib/account/access'
import { createServices } from '../lib/account/services'
import AuthScreen from './AuthScreen'
import Paywall from './Paywall'
import DeviceLimit from './DeviceLimit'
import '../styles/account.css'
import { tr, DIR } from '../lib/i18n'

// שער הכניסה: בלי חשבון ומנוי פעיל לא נכנסים. כשאין מפתחות, השער כבוי לגמרי.
// יציאה מהחשבון או סיום מנוי לא מוחקים שום נתון מהמכשיר.

const CACHE = 'mikva.account.v1' // בדיקת המנוי האחרונה, לשימוש בלי רשת
import { forgetSync } from '../lib/sync'

const Ctx = createContext({ enabled: false })
export const useAccount = () => useContext(Ctx)

const readCache = async () => {
  try { return JSON.parse((await Preferences.get({ key: CACHE })).value) } catch { return null }
}

function Gate({ children }) {
  const [stage, setStage] = useState('loading') // loading | auth | paywall | devices | open
  const [user, setUser] = useState(null)
  const [info, setInfo] = useState(null)
  const services = useRef(null)
  const current = useRef(null)
  const [canPurchase, setCanPurchase] = useState(false)

  // תשובה ממקור המנוי: שומרים ומחליטים
  const apply = useCallback(async (next, uid) => {
    const online = navigator.onLine
    const cache = await readCache()
    const blocked = next?.deviceAllowed === false
    const allowed = Boolean(next?.active) && !blocked
    if (next && (allowed || online)) {
      await Preferences.set({ key: CACHE, value: JSON.stringify({ uid, active: allowed, expiresAt: next.expiresAt, verifiedAt: Date.now() }) })
    }
    if (current.current?.uid !== uid) return
    setInfo(next)
    const open = decideAccess({ info: next, online, cache, uid })
    setStage(open ? 'open' : blocked && next.active ? 'devices' : 'paywall')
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
    user,
    getToken: () => services.current.getToken(),
    info,
    canPurchase,
    // מנוי מהאתר: בתוך אפליקציה אסור לקשר לדף שמוביל לתשלום (מדיניות Apple ו־Google)
    manageUrl: source === 'server' || info?.from === 'web'
      ? (inNativeApp ? null : info?.manageUrl)
      : info?.manageUrl || storeManageUrl,
    recheck: verify,
    async removeDevice(id) {
      await services.current.subscription.removeDevice(id)
      await verify()
    },
    signIn: (e, p) => services.current.signIn(e, p),
    verifyPassword: (password) => services.current.verifyPassword(password),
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
      await forgetSync()
      await services.current.signOut()
    },
    async deleteAccount(password) {
      await services.current.deleteAccount(password)
      await forget()
      await forgetSync()
    },
  }

  return (
    <Ctx.Provider value={account}>
      {stage === 'open' && children}
      {stage === 'loading' && <div className="ac ac-wait" dir={DIR}><p>{tr("רגע…")}</p></div>}
      {stage === 'auth' && <AuthScreen />}
      {stage === 'paywall' && <Paywall />}
      {stage === 'devices' && <DeviceLimit />}
    </Ctx.Provider>
  )
}

export default function AccountGate({ children }) {
  return gateEnabled ? <Gate>{children}</Gate> : children
}
