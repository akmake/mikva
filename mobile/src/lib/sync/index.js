// חיבור מנוע הסנכרון לאפליקציה: שרת, אחסון במכשיר ולולאה בזמן אמת.
import { Preferences } from '@capacitor/preferences'
import { mock, SUBSCRIPTION_URL } from '../account/config'
import { deviceId, deviceKind } from '../account/device'
import { exportDb, importDb, onSave } from '../localStore'
import { createSync } from './engine'

const KEY = 'mikva.sync.v1' // { uid, key, salt, version, base }
const URL_ = SUBSCRIPTION_URL.replace(/\/subscription\/?$/, '/sync')
const MOCK = import.meta.env.DEV && mock && typeof localStorage !== 'undefined' && localStorage.getItem('mikva.sync.mock') === '1'

export const syncAvailable = MOCK || Boolean(SUBSCRIPTION_URL)

const load = async () => {
  try { return JSON.parse((await Preferences.get({ key: KEY })).value) } catch { return null }
}
export const forgetSync = () => Preferences.remove({ key: KEY })

// אחרי שחזור מגיבוי ממזגים מחדש, כדי ששחזור ישן לא ימחק רשומות במכשיר השני
export async function resetSyncBase() {
  const s = await load()
  if (s) await Preferences.set({ key: KEY, value: JSON.stringify({ ...s, version: -1, base: { sightings: [], cycles: [], observations: [], settings: {} } }) })
}

function serverApi(getToken) {
  async function call(path, { method = 'GET', body, signal } = {}) {
    const res = await fetch(URL_ + path, {
      method,
      signal,
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${await getToken()}`,
        'X-Device-Id': await deviceId(),
        'X-Device-Kind': deviceKind(),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    })
    if (!res.ok && res.status !== 409) throw Object.assign(new Error(`sync ${res.status}`), { code: 'sync' })
    return res
  }
  return {
    get: async (since, wait, signal) => (await call(`?since=${since}${wait ? '&wait=1' : ''}`, { signal })).json(),
    async put(base, blob) {
      const res = await call('', { method: 'PUT', body: { base, blob } })
      return res.status === 409 ? { conflict: true } : res.json()
    },
    async remove() { await call('', { method: 'DELETE' }) },
  }
}

// לפיתוח בלי שרת: ה"שרת" הוא localStorage
function mockApi() {
  const K = 'mikva.sync.mockserver'
  const read = () => JSON.parse(localStorage.getItem(K) || '{"version":0}')
  return {
    async get(since, wait, signal) {
      for (let i = 0; wait && i < 25 && read().version === since && !signal?.aborted; i++) await new Promise((r) => setTimeout(r, 1000))
      const now = read()
      return now.version === since ? { version: since } : now
    },
    async put(base, blob) {
      if (read().version !== base && base !== 0) return { conflict: true }
      localStorage.setItem(K, JSON.stringify({ version: read().version + 1, blob }))
      return { version: read().version }
    },
    async remove() { localStorage.removeItem(K) },
  }
}

export function appSync(uid, getToken) {
  return createSync({
    api: MOCK ? mockApi() : serverApi(getToken),
    local: { read: exportDb, write: importDb },
    state: {
      load: async () => {
        const s = await load()
        return s?.uid === uid ? s : null
      },
      save: (s) => Preferences.set({ key: KEY, value: JSON.stringify({ ...s, uid }) }),
      clear: forgetSync,
    },
  })
}

// כל עוד האפליקציה פתוחה: ממתינים לשינוי מהשרת, ושולחים מיד כל שינוי מכאן.
export function runSync(sync, onChanged) {
  let stopped = false
  let abort = new AbortController()
  let wake = () => {}
  const poke = () => { abort.abort(); wake() }
  const sleep = (ms) => new Promise((resolve) => { wake = resolve; setTimeout(resolve, ms) })
  const visible = () => document.visibilityState === 'visible'

  ;(async () => {
    while (!stopped) {
      if (!visible()) { await sleep(60_000); continue }
      abort = new AbortController()
      try {
        const result = await sync.once({ wait: true, signal: abort.signal })
        if (result === 'off' || result === 'gone') await sleep(5_000)
        else {
          if (result === 'changed') await onChanged()
          await sleep(500)
        }
      } catch (e) {
        if (!abort.signal.aborted) await sleep(10_000) // אין רשת או שגיאה: מנסים שוב
      }
    }
  })()

  const offSave = onSave(() => setTimeout(poke, 100))
  document.addEventListener('visibilitychange', poke)
  return () => {
    stopped = true
    poke()
    offSave()
    document.removeEventListener('visibilitychange', poke)
  }
}
