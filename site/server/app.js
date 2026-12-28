import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import { PLANS } from './plans.js'
import { parseCustomer } from './customer.js'
import { addOrder, applyEvent, emptyRecord, MAX_DEVICES, redeemCoupon, registerDevice, removeDevice, statusOf } from './subscriptions.js'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const RECENT_LOGIN = 5 * 60 * 1000
const DAY = 24 * 3600 * 1000
const KINDS = ['android', 'ios', 'mobile-web', 'computer']

// האפליקציה שולחת מזהה אקראי וסוג מכשיר. אתר ניהול המנוי לא שולח, ולכן לא תופס מקום.
const deviceOf = (req) => {
  const id = req.get('x-device-id')
  if (!/^[\w-]{8,64}$/.test(id ?? '')) return null
  const kind = req.get('x-device-kind')
  return { id, kind: KINDS.includes(kind) ? kind : 'other' }
}

const route = (handler) => (req, res) => handler(req, res).catch((e) => {
  console.error(req.method, req.path, e.message)
  res.status(500).json({ error: 'משהו לא הצליח. נסי שוב.' })
})

function rateLimit(limit, windowMs) {
  const hits = new Map()
  return (req, res, next) => {
    const now = Date.now()
    const recent = (hits.get(req.ip) ?? []).filter((t) => now - t < windowMs)
    if (recent.length >= limit) return res.status(429).json({ error: 'יותר מדי ניסיונות, נסי שוב מאוחר יותר' })
    hits.set(req.ip, [...recent, now])
    if (hits.size > 5000) hits.clear()
    next()
  }
}

export function createApp({ config, store, provider, verify }) {
  const app = express()
  app.disable('x-powered-by')
  if (config.production) app.set('trust proxy', 1)
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' })
    if (config.production) res.set('Strict-Transport-Security', 'max-age=31536000')
    next()
  })

  const requireUser = (req, res, next) => {
    const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
    if (!token) return res.status(401).json({ error: 'צריך להתחבר' })
    verify(token).then((user) => { req.user = user; next() }, () => res.status(401).json({ error: 'צריך להתחבר מחדש' }))
  }

  // אירוע מספק התשלום: אימות, איתור הרשומה, עדכון
  async function handleEvent(input) {
    let event
    try { event = await provider.parseEvent(input) } catch (e) { return { status: 400, error: e.message } }
    const found = await store.find(event)
    if (!found) return { status: 404, error: 'unknown order' }
    let outcome
    await store.mutate(found.uid, (record) => {
      outcome = applyEvent(record ?? found, event)
      return outcome.record
    })
    if (outcome.cancelRef) await provider.cancel(outcome.cancelRef)
    return outcome.result === 'rejected' ? { status: 400, error: outcome.reason } : { status: 200, result: outcome.result }
  }

  app.post('/api/webhooks/:provider', express.raw({ type: '*/*', limit: '100kb' }), route(async (req, res) => {
    if (req.params.provider !== provider.name) return res.status(404).end()
    const { status, ...body } = await handleEvent({ headers: req.headers, rawBody: req.body.toString('utf8') })
    res.status(status).json(body)
  }))

  // סנכרון בין שני המכשירים של החשבון. השרת שומר גוש מוצפן ומספר גרסה, ולא יכול לקרוא אותו.
  const syncCors = cors({ origin: config.appOrigins, methods: ['GET', 'PUT', 'DELETE'], allowedHeaders: ['Authorization', 'Content-Type', 'X-Device-Id', 'X-Device-Kind'] })
  const waiting = new Map() // uid → מי שממתינה לשינוי
  const changed = (uid) => { waiting.get(uid)?.forEach((done) => done()); waiting.delete(uid) }
  const waitForChange = (uid, res) => new Promise((resolve) => {
    const set = waiting.get(uid) ?? new Set()
    const done = () => { clearTimeout(timer); set.delete(done); resolve() }
    const timer = setTimeout(done, config.syncWaitMs ?? 25_000)
    waiting.set(uid, set.add(done))
    res.on('close', done)
  })
  // רק מכשיר שרשום בחשבון (עד שניים). מכשיר שהוסר מפסיק לקבל עדכונים.
  const requireDevice = (req, res, next) => {
    const device = deviceOf(req)
    store.get(req.user.uid).then((record) => {
      if (!device || !record?.devices?.some((d) => d.id === device.id)) return res.status(403).json({ error: 'המכשיר לא מחובר לחשבון' })
      next()
    }, next)
  }
  const sync = [syncCors, requireUser, requireDevice]
  app.options('/api/sync', syncCors)
  app.get('/api/sync', ...sync, route(async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const { uid } = req.user
    const since = Number(req.query.since)
    let current = await store.getSync(uid)
    if (req.query.wait && (current?.version ?? 0) === since) {
      await waitForChange(uid, res)
      if (res.destroyed) return
      current = await store.getSync(uid)
    }
    const version = current?.version ?? 0
    res.json(version === since || !current ? { version } : { version, blob: current.blob })
  }))
  app.put('/api/sync', ...sync, rateLimit(300, 10 * 60 * 1000), express.json({ limit: '600kb' }), route(async (req, res) => {
    const { base, blob } = req.body ?? {}
    if (!Number.isInteger(base) || base < 0 || typeof blob !== 'string' || !blob.startsWith('{"type":"mikva-backup"')) return res.status(400).json({ error: 'בקשה לא תקינה' })
    const version = await store.putSync(req.user.uid, base, blob)
    if (version === null) return res.status(409).json({ error: 'conflict' })
    changed(req.user.uid)
    res.json({ version })
  }))
  app.delete('/api/sync', ...sync, route(async (req, res) => {
    await store.removeSync(req.user.uid)
    changed(req.user.uid)
    res.status(204).end()
  }))

  app.use(express.json({ limit: '10kb' }))

  app.get('/api/config', (req, res) => res.json({
    firebase: config.devAuth ? null : config.firebase,
    testPayments: provider.name === 'fake',
    contactEmail: config.contactEmail,
    webApp: Boolean(config.webAppDir),
    plans: PLANS,
  }))

  // הכתובת שהאפליקציה פונה אליה (VITE_SUBSCRIPTION_URL)
  const appCors = cors({ origin: config.appOrigins, methods: ['GET', 'DELETE'], allowedHeaders: ['Authorization', 'X-Device-Id', 'X-Device-Kind'] })
  app.options('/api/subscription', appCors)
  app.get('/api/subscription', appCors, requireUser, route(async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const { uid, email } = req.user
    let record = await store.get(uid)
    let deviceAllowed = true
    const device = deviceOf(req)
    if (device) {
      const known = record?.devices?.find((d) => d.id === device.id)
      if (!known || Date.now() - Date.parse(known.lastSeenAt) > DAY) {
        record = await store.mutate(uid, (r) => {
          const out = registerDevice(r ?? emptyRecord(uid, email), device)
          deviceAllowed = out.allowed
          return out.record
        })
      }
    }
    res.json({
      ...statusOf(record), manageUrl: `${config.siteUrl}/account`,
      deviceAllowed, devices: record?.devices ?? [], maxDevices: MAX_DEVICES,
    })
  }))

  app.options('/api/subscription/devices/:id', appCors)
  app.delete('/api/subscription/devices/:id', appCors, requireUser, route(async (req, res) => {
    if (await store.get(req.user.uid)) await store.mutate(req.user.uid, (r) => r && removeDevice(r, req.params.id))
    res.status(204).end()
  }))

  // מחיקת חשבון: קודם מבטלים את החיוב, ורק אז מוחקים. אם הביטול נכשל, לא מוחקים.
  app.delete('/api/subscription', appCors, requireUser, route(async (req, res) => {
    if (Date.now() - req.user.authTime > RECENT_LOGIN) return res.status(401).json({ error: 'צריך להזין שוב את הסיסמה' })
    const record = await store.get(req.user.uid)
    if (record?.renews) await provider.cancel(record.subscriptionRef)
    await store.remove(req.user.uid)
    changed(req.user.uid)
    res.status(204).end()
  }))

  app.post('/api/checkout', rateLimit(10, 10 * 60 * 1000), requireUser, route(async (req, res) => {
    const plan = Object.hasOwn(PLANS, req.body?.plan) ? PLANS[req.body.plan] : null
    if (!plan) return res.status(400).json({ error: 'תוכנית לא מוכרת' })
    const customer = parseCustomer(req.body)
    if (customer.error) return res.status(400).json({ error: customer.error })
    const current = await store.get(req.user.uid)
    if (current?.renews && statusOf(current).active) return res.status(409).json({ error: 'כבר יש לך מנוי פעיל' })
    const order = { id: crypto.randomUUID(), plan: req.body.plan, createdAt: new Date().toISOString() }
    await store.mutate(req.user.uid, (r) => addOrder(r ?? emptyRecord(req.user.uid, req.user.email), order))
    const { url } = await provider.createCheckout({
      orderId: order.id, plan: order.plan, price: plan.price, currency: plan.currency, email: req.user.email, ...customer,
      successUrl: `${config.siteUrl}/thanks`, cancelUrl: `${config.siteUrl}/account`,
      notifyUrl: `${config.siteUrl}/api/webhooks/${provider.name}`,
    })
    res.json({ url })
  }))

  const COUPON_ERRORS = { used: 'כבר השתמשת בקוד קופון', subscriber: 'הקוד מיועד למצטרפות חדשות', full: 'הקוד כבר נוצל עד הסוף' }
  app.post('/api/coupon', rateLimit(10, 10 * 60 * 1000), requireUser, route(async (req, res) => {
    const code = String(req.body?.code ?? '').trim().toUpperCase()
    const max = config.coupons?.get(code)
    if (!max) return res.status(400).json({ error: 'הקוד לא תקין' })
    let result
    const record = await store.mutate(req.user.uid, async (r) => {
      const base = r ?? emptyRecord(req.user.uid, req.user.email)
      if (await store.countCoupon(code) >= max) { result = 'full'; return r }
      const out = redeemCoupon(base, code)
      result = out.result
      return out.record
    })
    if (result !== 'ok') return res.status(409).json({ error: COUPON_ERRORS[result] })
    res.json(statusOf(record))
  }))

  app.post('/api/cancel', requireUser, route(async (req, res) => {
    const record = await store.get(req.user.uid)
    if (!record?.renews) return res.status(409).json({ error: 'אין מנוי שמתחדש' })
    await provider.cancel(record.subscriptionRef)
    await store.mutate(req.user.uid, (r) => ({ ...r, renews: false }))
    res.json(statusOf({ ...record, renews: false }))
  }))

  // דף התשלום המדומה (רק עם הספק המדומה, שחסום ב־production)
  if (provider.name === 'fake' && !config.production) {
    app.get('/fake-pay', route(async (req, res) => {
      const record = await store.find({ orderId: String(req.query.order ?? '') })
      const order = record?.orders.find((o) => o.id === req.query.order)
      if (!order) return res.status(404).send('הזמנה לא קיימת')
      const { price, title } = PLANS[order.plan]
      res.type('html').send(fakePage(order.id, title, price))
    }))
    app.post('/api/fake/pay', express.urlencoded({ extended: false }), route(async (req, res) => {
      const orderId = String(req.body.order ?? '')
      const record = await store.find({ orderId })
      const order = record?.orders.find((o) => o.id === orderId)
      if (!order) return res.status(404).send('הזמנה לא קיימת')
      if (req.body.outcome !== 'paid') return res.redirect(303, '/account?payment=failed')
      await handleEvent(provider.signedRequest({
        id: `paid-${orderId}`, type: 'paid', orderId, subscriptionRef: `sub-${orderId}`,
        amount: PLANS[order.plan].price, currency: PLANS[order.plan].currency,
      }))
      res.redirect(303, '/thanks')
    }))
  }

  app.use('/api', (req, res) => res.status(404).json({ error: 'not found' }))

  // גרסת הדפדפן של האפליקציה (למחשב): הבנייה של mobile/, אם הוגדרה
  if (config.webAppDir) app.use('/app', express.static(config.webAppDir))

  if (fs.existsSync(dist)) {
    app.use(express.static(dist))
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')))
  }
  return app
}

// המזהה נוצר בשרת (UUID), ולכן בטוח לשתול אותו בדף
const fakePage = (order, title, price) => `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>תשלום לבדיקה</title>
<body style="font-family:system-ui;max-width:380px;margin:40px auto;padding:0 20px;text-align:center">
<p style="background:#fdf1dc;padding:10px;border-radius:10px">דף בדיקה. לא נגבה כסף ולא מזינים כרטיס.</p>
<h1>${title}</h1><p style="font-size:28px">₪${price}</p>
<form method="post" action="/api/fake/pay"><input type="hidden" name="order" value="${order}">
<button name="outcome" value="paid" style="width:100%;padding:14px;font-size:16px">לדמות תשלום שהצליח</button>
<button name="outcome" value="failed" style="width:100%;padding:14px;font-size:16px;margin-top:8px">לדמות תשלום שנכשל</button></form></body></html>`
