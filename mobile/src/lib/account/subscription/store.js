// מנוי שנרכש בחנות: RevenueCat מעל Google Play Billing.
import { ENTITLEMENT, revenueCatKey } from '../config'

export async function createStoreSubscription() {
  const { Purchases } = await import('@revenuecat/purchases-capacitor')
  let storeUser = null // המזהה שהוגדר ב־RevenueCat

  async function identify(uid) {
    if (storeUser === uid) return
    if (!storeUser) await Purchases.configure({ apiKey: revenueCatKey, appUserID: uid })
    else await Purchases.logIn({ appUserID: uid })
    storeUser = uid
  }

  const statusOf = (customerInfo) => {
    const e = customerInfo.entitlements.active[ENTITLEMENT]
    return { active: Boolean(e), expiresAt: e?.expirationDate ?? null, manageUrl: customerInfo.managementURL }
  }

  return {
    async status(uid) {
      await identify(uid)
      return statusOf((await Purchases.getCustomerInfo()).customerInfo)
    },
    async forget() {
      if (!storeUser) return
      try { await Purchases.logOut() } catch { /* בלי רשת: ההגדרה הבאה תחליף את המשתמש */ }
    },
    purchase: {
      // המחירים מגיעים מהחנות בלבד
      async plans() {
        const { current } = await Purchases.getOfferings()
        const plan = (pkg) => pkg && { pkg, price: pkg.product.priceString, amount: pkg.product.price }
        return { monthly: plan(current?.monthly), annual: plan(current?.annual) }
      },
      async buy(plan) {
        try {
          return statusOf((await Purchases.purchasePackage({ aPackage: plan.pkg })).customerInfo)
        } catch (e) {
          if (e?.userCancelled || String(e?.code) === '1') return null // ביטלה בחלון התשלום
          throw e
        }
      },
      async restore(uid) {
        await identify(uid)
        return statusOf((await Purchases.restorePurchases()).customerInfo)
      },
    },
  }
}
