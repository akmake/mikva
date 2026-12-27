// שמירת המנויים: MongoDB, או קובץ מקומי בפיתוח. mutate קורא, משנה ושומר כפעולה אחת.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export function fileStore(file = fileURLToPath(new URL('../data/subscriptions.json', import.meta.url))) {
  let queue = Promise.resolve()
  // הסנכרון בקובץ נפרד: { uid: { version, blob } } — תוכן מוצפן בלבד
  const syncFile = file.replace(/\.json$/, '.sync.json')
  const readSync = async () => {
    try { return JSON.parse(await fs.readFile(syncFile, 'utf8')) } catch (e) { if (e.code === 'ENOENT') return {}; throw e }
  }
  const writeSync = async (all) => {
    await fs.mkdir(path.dirname(syncFile), { recursive: true })
    await fs.writeFile(syncFile, JSON.stringify(all))
  }
  const read = async () => {
    try { return JSON.parse(await fs.readFile(file, 'utf8')) } catch (e) { if (e.code === 'ENOENT') return {}; throw e }
  }
  const write = async (all) => {
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.writeFile(file, JSON.stringify(all, null, 1))
  }
  const inTurn = (job) => {
    const run = queue.then(job)
    queue = run.catch(() => {})
    return run
  }
  return {
    get: async (uid) => (await read())[uid] ?? null,
    find: async ({ orderId, subscriptionRef }) => Object.values(await read()).find((r) =>
      (orderId && r.orders.some((o) => o.id === orderId)) || (subscriptionRef && r.subscriptionRef === subscriptionRef)) ?? null,
    countCoupon: async (code) => Object.values(await read()).filter((r) => r.coupon === code).length,
    mutate: (uid, change) => inTurn(async () => {
      const all = await read()
      const next = await change(all[uid] ?? null)
      if (next) all[uid] = next
      await write(all)
      return next
    }),
    remove: (uid) => inTurn(async () => {
      const all = await read()
      delete all[uid]
      await write(all)
      const sync = await readSync()
      delete sync[uid]
      await writeSync(sync)
    }),
    getSync: (uid) => inTurn(async () => (await readSync())[uid] ?? null),
    // נכתב רק אם אף אחד לא שינה מאז base. מחזיר את הגרסה החדשה, או null
    putSync: (uid, base, blob) => inTurn(async () => {
      const all = await readSync()
      const version = all[uid]?.version ?? 0
      if (version !== base) return null
      all[uid] = { version: version + 1, blob }
      await writeSync(all)
      return version + 1
    }),
    removeSync: (uid) => inTurn(async () => {
      const all = await readSync()
      delete all[uid]
      await writeSync(all)
    }),
  }
}

export async function mongoStore(uri) {
  const { default: mongoose } = await import('mongoose')
  await mongoose.connect(uri)
  const Model = mongoose.model('Subscription', new mongoose.Schema({
    uid: { type: String, required: true, unique: true },
    email: String,
    plan: String,
    paidUntil: String,
    lastFailureAt: String,
    coupon: { type: String, index: true },
    renews: Boolean,
    subscriptionRef: { type: String, index: true },
    orders: [{ _id: false, id: { type: String, index: true }, plan: String, createdAt: String }],
    events: [String],
    devices: [{ _id: false, id: String, kind: String, addedAt: String, lastSeenAt: String }],
  }, { timestamps: true, optimisticConcurrency: true }))

  const Sync = mongoose.model('Sync', new mongoose.Schema({
    uid: { type: String, required: true, unique: true },
    version: Number,
    blob: String,
  }, { timestamps: true }))

  const plain = (doc) => doc && doc.toObject({ versionKey: false })
  return {
    get: async (uid) => plain(await Model.findOne({ uid })),
    find: async ({ orderId, subscriptionRef }) => plain(await Model.findOne({
      $or: [orderId && { 'orders.id': orderId }, subscriptionRef && { subscriptionRef }].filter(Boolean),
    })),
    countCoupon: (code) => Model.countDocuments({ coupon: code }),
    async mutate(uid, change) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const doc = await Model.findOne({ uid })
        const next = await change(plain(doc))
        if (!next) return null
        const { _id, createdAt, updatedAt, ...fields } = next
        try {
          if (doc) { doc.set(fields); await doc.save() } else await Model.create(fields)
          return next
        } catch (e) {
          if (e.name !== 'VersionError' && e.code !== 11000) throw e // כתיבה מקבילה: קוראים שוב
        }
      }
      throw new Error('subscription write conflict')
    },
    remove: (uid) => Promise.all([Model.deleteOne({ uid }), Sync.deleteOne({ uid })]),
    getSync: (uid) => Sync.findOne({ uid }, { _id: 0, version: 1, blob: 1 }).lean(),
    async putSync(uid, base, blob) {
      if (base === 0) {
        try { await Sync.create({ uid, version: 1, blob }); return 1 } catch (e) { if (e.code === 11000) return null; throw e }
      }
      const done = await Sync.findOneAndUpdate({ uid, version: base }, { version: base + 1, blob })
      return done ? base + 1 : null
    },
    removeSync: (uid) => Sync.deleteOne({ uid }),
  }
}
