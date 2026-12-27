// הצפנה (AES-256) לגיבוי ולסנכרון. המפתח נגזר מהסיסמה (PBKDF2), והסיסמה עצמה לא נשמרת.
const ITERATIONS = 310_000
export const fail = (code) => { throw Object.assign(new Error(code), { code }) }

const toB64 = (u8) => {
  let s = ''
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  return btoa(s)
}
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export async function backupKey(password, salt = toB64(crypto.getRandomValues(new Uint8Array(16)))) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromB64(salt), iterations: ITERATIONS, hash: 'SHA-256' }, base, 256)
  return { salt, key: toB64(new Uint8Array(bits)) }
}

const aes = (key) => crypto.subtle.importKey('raw', fromB64(key), 'AES-GCM', false, ['encrypt', 'decrypt'])

export async function sealWithKey(db, key, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key), new TextEncoder().encode(JSON.stringify(db)))
  return JSON.stringify({ type: 'mikva-backup', version: 1, createdAt: new Date().toISOString(), salt, iv: toB64(iv), data: toB64(new Uint8Array(sealed)) })
}

export function parseSealed(text) {
  let file
  try { file = JSON.parse(text) } catch { fail('bad-file') }
  if (file?.type !== 'mikva-backup' || file.version !== 1) fail('bad-file')
  return file
}

export async function openWithKey(text, key) {
  const file = parseSealed(text)
  let db
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(file.iv) }, await aes(key), fromB64(file.data))
    db = JSON.parse(new TextDecoder().decode(plain))
  } catch { fail('bad-password') }
  if (![db?.sightings, db?.cycles, db?.observations].every(Array.isArray) || typeof db.settings !== 'object') fail('bad-file')
  return db
}
