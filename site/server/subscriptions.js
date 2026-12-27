// כללי המנוי, בלי רשת ובלי מסד נתונים.
import { PLANS } from './plans.js'

export const emptyRecord = (uid, email) => ({ uid, email, plan: null, paidUntil: null, renews: false, subscriptionRef: null, orders: [], events: [], devices: [] })

// כל מנוי: עד שני מכשירים (טלפון או מחשב). מכשיר שלישי צריך להסיר אחד.
export const MAX_DEVICES = 2

export function registerDevice(record, device, now = Date.now()) {
  const devices = record.devices ?? []
  const at = new Date(now).toISOString()
  if (devices.some((d) => d.id === device.id)) {
    return { record: { ...record, devices: devices.map((d) => (d.id === device.id ? { ...d, lastSeenAt: at } : d)) }, allowed: true }
  }
  if (devices.length >= MAX_DEVICES) return { record, allowed: false }
  return { record: { ...record, devices: [...devices, { ...device, addedAt: at, lastSeenAt: at }] }, allowed: true }
}

export const removeDevice = (record, id) => ({ ...record, devices: (record.devices ?? []).filter((d) => d.id !== id) })

export function statusOf(record, now = Date.now()) {
  const until = record?.paidUntil ?? null
  return {
    active: Boolean(until) && Date.parse(until) > now,
    expiresAt: until,
    plan: record?.plan ?? null,
    renews: Boolean(record?.renews),
  }
}

// הוספת חודשים לפי לוח השנה; 31 בינואר ועוד חודש = סוף פברואר
export function addMonths(date, months) {
  const d = new Date(date)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d
}

// קוד קופון: חודש חינם, פעם אחת, למי שעוד לא היה מנוי. בלי חידוש ובלי חיוב.
export function redeemCoupon(record, code, now = Date.now()) {
  if (record.coupon) return { record, result: 'used' }
  if (record.paidUntil) return { record, result: 'subscriber' }
  return { record: { ...record, coupon: code, plan: 'trial', renews: false, paidUntil: addMonths(now, 1).toISOString() }, result: 'ok' }
}

export const addOrder = (record, order) => ({ ...record, orders: [...record.orders, order].slice(-20) })

// אירוע מאומת מספק התשלום ← רשומה חדשה.
// result: applied / duplicate / rejected. cancelRef: הוראת קבע כפולה שצריך לבטל.
export function applyEvent(record, event, now = Date.now()) {
  if (record.events.includes(event.id)) return { record, result: 'duplicate' }
  const order = record.orders.find((o) => o.id === event.orderId)
    ?? (event.subscriptionRef && event.subscriptionRef === record.subscriptionRef ? record.orders.find((o) => o.plan === record.plan) : null)
  if (!order) return { record, result: 'rejected', reason: 'unknown order' }

  const next = { ...record, events: [...record.events, event.id].slice(-200) }
  let cancelRef = null

  if (event.type === 'paid') {
    const plan = PLANS[order.plan]
    if (event.amount !== plan.price || event.currency !== plan.currency) return { record, result: 'rejected', reason: 'amount mismatch' }
    if (record.renews && record.subscriptionRef && record.subscriptionRef !== event.subscriptionRef) cancelRef = record.subscriptionRef
    const from = Math.max(now, record.paidUntil ? Date.parse(record.paidUntil) : 0)
    next.paidUntil = addMonths(from, plan.months).toISOString()
    next.plan = order.plan
    next.renews = Boolean(event.subscriptionRef)
    next.subscriptionRef = event.subscriptionRef ?? null
  } else if (event.type === 'canceled') {
    if (event.subscriptionRef === record.subscriptionRef) next.renews = false
  } else if (event.type === 'refunded') {
    next.paidUntil = new Date(now).toISOString()
    next.renews = false
  } else if (event.type === 'failed') {
    next.lastFailureAt = new Date(now).toISOString() // הגישה נשארת עד סוף התקופה ששולמה
  } else {
    return { record, result: 'rejected', reason: 'unknown type' }
  }
  return { record: next, result: 'applied', cancelRef }
}
