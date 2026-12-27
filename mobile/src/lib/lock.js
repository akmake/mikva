// קוד נעילה לאפליקציה. נשמר רק כגיבוב (PBKDF2), במכשיר בלבד, ולא נכנס לגיבוי.
import { Preferences } from '@capacitor/preferences'

const KEY = 'mikva.lock.v1' // אותו שם נקרא גם ב־MainActivity (חסימת צילום מסך)
const TRIES = 'mikva.lock.tries.v1'
export const PIN_LENGTH = 4
const FREE_TRIES = 5
const WAIT = 30_000

const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('')
const unhex = (s) => Uint8Array.from(s.match(/../g), (h) => parseInt(h, 16))
const read = async (key) => {
  try { return JSON.parse((await Preferences.get({ key })).value) } catch { return null }
}

async function digest(pin, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 200_000, hash: 'SHA-256' }, base, 256)))
}

export const hasLock = async () => Boolean(await read(KEY))

export async function setPin(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  await Preferences.set({ key: KEY, value: JSON.stringify({ salt: hex(salt), hash: await digest(pin, salt) }) })
  await Preferences.remove({ key: TRIES })
}

export async function removePin() {
  await Preferences.remove({ key: KEY })
  await Preferences.remove({ key: TRIES })
}

// ok / wrong / wait. אחרי חמש טעויות כל ניסיון נוסף מחכה חצי דקה.
export async function checkPin(pin, now = Date.now()) {
  const lock = await read(KEY)
  if (!lock) return { ok: true }
  const tries = (await read(TRIES)) ?? { count: 0, until: 0 }
  if (now < tries.until) return { ok: false, wait: Math.ceil((tries.until - now) / 1000) }
  if ((await digest(pin, unhex(lock.salt))) === lock.hash) {
    await Preferences.remove({ key: TRIES })
    return { ok: true }
  }
  const count = tries.count + 1
  const until = count >= FREE_TRIES ? now + WAIT : 0
  await Preferences.set({ key: TRIES, value: JSON.stringify({ count, until }) })
  return { ok: false, wait: until ? WAIT / 1000 : 0 }
}
