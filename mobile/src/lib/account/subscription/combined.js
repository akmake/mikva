// אייפון: מנוי מהאתר או מ־App Store, ומספיק שאחד מהם פעיל. רכישה נעשית בחנות.
// מצב המכשירים המחוברים מגיע תמיד מהשרת, גם כשהמנוי מהחנות.
export function combineSubscriptions(server, store) {
  const merge = (web, shop) => {
    if (web?.active) return { ...web, from: 'web' }
    return shop && { ...shop, ...(web && { deviceAllowed: web.deviceAllowed, devices: web.devices, deviceId: web.deviceId }) }
  }
  const afterStore = async (shop) => shop && merge(await server.status().catch(() => null), shop)

  return {
    async status(uid) {
      const [web, shop] = await Promise.allSettled([server.status(uid), store.status(uid)])
      const info = merge(web.value, shop.value)
      if (info?.active) return info
      // אם אחת הבדיקות נכשלה, לא ידוע שאין מנוי
      const failed = [web, shop].find((r) => r.status === 'rejected')
      if (failed) throw failed.reason
      return info
    },
    async forget() {
      await server.forget()
      await store.forget()
    },
    remove: () => server.remove(),
    removeDevice: (id) => server.removeDevice(id),
    purchase: {
      plans: () => store.purchase.plans(),
      buy: async (plan) => afterStore(await store.purchase.buy(plan)),
      restore: async (uid) => afterStore(await store.purchase.restore(uid)),
    },
  }
}
