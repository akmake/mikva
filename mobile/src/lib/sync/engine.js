// סנכרון בין שני המכשירים של אותו חשבון. בלי תלות בדפדפן או ב־Capacitor, כדי שאפשר לבדוק.
// בשרת נשמר רק גוש מוצפן ומספר גרסה. המיזוג נעשה כאן: משווים כל רשומה למה
// שסונכרן בפעם האחרונה (base), כך ששינויים משני המכשירים נשמרים.
import { backupKey, fail, openWithKey, parseSealed, sealWithKey } from '../sealed.js'

const LISTS = ['sightings', 'cycles', 'observations']
// הגדרות שנשארות של כל מכשיר בנפרד: תזכורות ותצוגה
const PRIVATE_SETTINGS = ['reminders', 'calendarMode']

export const emptyShared = () => ({ sightings: [], cycles: [], observations: [], settings: {} })

export function pick(db) {
  const settings = Object.fromEntries(Object.entries(db.settings ?? {}).filter(([k, v]) => !PRIVATE_SETTINGS.includes(k) && v !== undefined))
  return JSON.parse(JSON.stringify({ sightings: db.sightings, cycles: db.cycles, observations: db.observations, settings }))
}

export function apply(db, shared) {
  const own = Object.fromEntries(PRIVATE_SETTINGS.map((k) => [k, db.settings?.[k]]).filter(([, v]) => v !== undefined))
  return { ...db, sightings: shared.sightings, cycles: shared.cycles, observations: shared.observations, settings: { ...shared.settings, ...own } }
}

const canon = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x))
const sorted = (s) => ({ ...s, ...Object.fromEntries(LISTS.map((k) => [k, [...s[k]].sort((a, b) => String(a._id).localeCompare(String(b._id)))])) })
export const same = (a, b) => canon(sorted(a)) === canon(sorted(b))

// מה שלא השתנה אצלי מאז הסנכרון הקודם — לוקחים מהצד השני (כולל מחיקה). אחרת שלי.
const choose = (base, mine, theirs) => (canon(mine) === canon(base) ? theirs : mine)

export function merge(base, mine, theirs) {
  const out = { settings: {} }
  for (const list of LISTS) {
    const by = (s) => new Map(s[list].map((r) => [String(r._id), r]))
    const [b, m, t] = [by(base), by(mine), by(theirs)]
    const ids = new Set([...t.keys(), ...m.keys()])
    out[list] = [...ids].map((id) => choose(b.get(id), m.get(id), t.get(id))).filter(Boolean)
  }
  for (const key of new Set([...Object.keys(mine.settings), ...Object.keys(theirs.settings)])) {
    const value = choose(base.settings[key], mine.settings[key], theirs.settings[key])
    if (value !== undefined) out.settings[key] = value
  }
  // נידה לא יכולה להצביע על ראייה שנמחקה במכשיר השני
  const seen = new Set(out.sightings.map((s) => String(s._id)))
  out.cycles = out.cycles
    .map((c) => ({ ...c, bleedings: (c.bleedings ?? []).filter((id) => seen.has(String(id))) }))
    .filter((c) => c.bleedings.length)
  return out
}

const hasData = (s) => LISTS.some((k) => s[k].length)

/**
 * api: get(since, wait, signal) → { version, blob? } · put(base, blob) → { version } או { conflict: true } · remove()
 * local: read() → db · write(db)     state: load() → {key, salt, version, base} · save(s) · clear()
 */
export function createSync({ api, local, state }) {
  const push = async (s, shared) => {
    const out = await api.put(s.version, await sealWithKey(shared, s.key, s.salt))
    if (out.conflict) return false
    await state.save({ ...s, version: out.version, base: shared })
    return true
  }

  // סיבוב אחד. מחזיר 'off' / 'gone' (כובה מהמכשיר השני) / 'changed' (הנתונים כאן השתנו) / 'same'.
  async function once({ wait = false, signal } = {}) {
    let changed = false
    for (let attempt = 0; attempt < 3; attempt++) {
      let s = await state.load()
      if (!s) return 'off'
      const dirty = !same(pick(await local.read()), s.base)
      const remote = await api.get(s.version, wait && !dirty && !changed, signal)
      if (remote.version === 0 && s.version > 0) {
        await state.clear()
        return 'gone'
      }
      if (remote.blob && remote.version !== s.version) {
        const theirs = await openWithKey(remote.blob, s.key)
        const db = await local.read() // אחרי כל ההמתנות, כדי לא לדרוס רישום שנעשה בינתיים
        const mine = pick(db)
        const merged = merge(s.base, mine, theirs)
        if (!same(merged, mine)) {
          await local.write(apply(db, merged))
          changed = true
        }
        s = { ...s, version: remote.version, base: theirs }
        await state.save(s)
      }
      const now = pick(await local.read())
      if (same(now, s.base) || await push(s, now)) break
    }
    return changed ? 'changed' : 'same'
  }

  return {
    once,
    // מה יש בשרת: כלום, או גוש מוצפן
    peek: () => api.get(-1, false),

    // מכשיר ראשון
    async start(password) {
      const { key, salt } = await backupKey(password)
      const remote = await api.get(-1, false)
      const s = { key, salt, version: remote.version, base: emptyShared() }
      if (!await push(s, pick(await local.read()))) fail('conflict')
    },

    // מכשיר שני: פותחים את מה שיש. keep = 'theirs' (לקחת) או 'mine' (להחליף במה שכאן)
    async join(password, keep) {
      const remote = await api.get(-1, false)
      if (!remote.blob) fail('no-sync')
      const { salt } = parseSealed(remote.blob)
      const { key } = await backupKey(password, salt)
      const theirs = await openWithKey(remote.blob, key)
      const db = await local.read()
      const mine = pick(db)
      const s = { key, salt, version: remote.version, base: theirs }
      // בשני הצדדים יש רשומות: שואלים, כדי לא ליצור כפילויות
      if (!keep && hasData(mine) && hasData(theirs) && !same(mine, theirs)) return 'choose'
      if (keep === 'mine' || (!keep && !hasData(theirs))) {
        if (!await push(s, mine)) fail('conflict')
      } else {
        await local.write(apply(db, theirs))
        await state.save(s)
      }
      return 'ok'
    },

    stop: () => state.clear(),
    async stopForBoth() {
      await api.remove()
      await state.clear()
    },
  }
}
