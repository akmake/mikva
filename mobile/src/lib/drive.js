// גיבוי לדרייב של המשתמשת, כמו בוואטסאפ: קובץ אחד בתיקייה מוסתרת של האפליקציה
// (appDataFolder). ההרשאה לא נותנת גישה לשום קובץ אחר. הקובץ מוצפן בסיסמה שלה,
// כך שגם Google ואנחנו לא יכולים לקרוא אותו.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { backupKey, openBackup, sealWithKey } from './backup'
import { exportDb, onSave } from './localStore'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata'
const API = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'
const FILE = 'backup.bak'
const STATE = 'mikva.drive.v1' // { salt, key, last, digest } — לא נכנס לגיבוי
const MOCK = import.meta.env.DEV && typeof localStorage !== 'undefined' && localStorage.getItem('mikva.drive.mock') === '1'

export const driveAvailable = MOCK || Boolean(CLIENT_ID)

const fail = (code) => { throw Object.assign(new Error(code), { code }) }
const DriveAuth = registerPlugin('DriveAuth')

// ── הרשאה ────────────────────────────────────────────────────────────────
let webToken = null
let gis = null
export function prepareDrive() {
  if (MOCK || !CLIENT_ID || Capacitor.isNativePlatform()) return Promise.resolve()
  gis ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = resolve
    script.onerror = () => { gis = null; reject(Object.assign(new Error('network'), { code: 'network' })) }
    document.head.appendChild(script)
  })
  return gis
}

// interactive=false: בלי לפתוח חלון. אם אין הרשאה קיימת, נכשל בשקט.
async function token(interactive) {
  if (MOCK) return 'mock'
  if (Capacitor.isNativePlatform()) {
    try { return (await DriveAuth.token({ interactive })).token } catch { fail('drive-auth') }
  }
  if (webToken && webToken.until > Date.now()) return webToken.value
  if (!interactive) fail('drive-auth')
  await prepareDrive()
  return new Promise((resolve, reject) => {
    const deny = () => reject(Object.assign(new Error('drive-auth'), { code: 'drive-auth' }))
    window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      error_callback: deny,
      callback: (r) => {
        if (!r.access_token) return deny()
        webToken = { value: r.access_token, until: Date.now() + (Number(r.expires_in) - 60) * 1000 }
        resolve(r.access_token)
      },
    }).requestAccessToken()
  })
}

// ── הקובץ ────────────────────────────────────────────────────────────────
async function request(auth, url, options = {}) {
  let res
  try { res = await fetch(url, { ...options, headers: { Authorization: `Bearer ${auth}`, ...options.headers } }) } catch { fail('network') }
  if (res.status === 401 || res.status === 403) { webToken = null; fail('drive-auth') }
  if (!res.ok) fail('drive')
  return res
}

const MOCK_FILE = 'mikva.drive.mockfile'
async function findFile(auth) {
  if (MOCK) return JSON.parse(localStorage.getItem(MOCK_FILE) || 'null')
  const query = new URLSearchParams({ spaces: 'appDataFolder', q: `name='${FILE}'`, fields: 'files(id,modifiedTime)', orderBy: 'modifiedTime desc' })
  return (await (await request(auth, `${API}?${query}`)).json()).files[0] ?? null
}

async function writeFile(auth, text) {
  if (MOCK) return localStorage.setItem(MOCK_FILE, JSON.stringify({ id: 'mock', modifiedTime: new Date().toISOString(), text }))
  const file = await findFile(auth)
  if (file) return request(auth, `${UPLOAD}/${file.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: text })
  const boundary = `b${crypto.getRandomValues(new Uint32Array(2)).join('')}`
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ['appDataFolder'] })}\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n${text}\r\n--${boundary}--`
  return request(auth, `${UPLOAD}?uploadType=multipart`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body })
}

// ── מצב במכשיר ───────────────────────────────────────────────────────────
export async function driveState() {
  try { return JSON.parse((await Preferences.get({ key: STATE })).value) } catch { return null }
}
const saveState = (state) => Preferences.set({ key: STATE, value: JSON.stringify(state) })
export const forgetDrive = () => Preferences.remove({ key: STATE })

const digest = async (db) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(db))))).join(',')
const hasData = (db) => db.sightings.length + db.cycles.length + db.observations.length > 0

// ── פעולות ───────────────────────────────────────────────────────────────
// מתחברים, ובודקים אם כבר יש גיבוי (לפני שדורסים אותו)
export async function connectDrive() {
  const file = await findFile(await token(true))
  return file && { id: file.id, modified: file.modifiedTime }
}

async function upload(state, interactive) {
  const db = await exportDb()
  const sum = await digest(db)
  const auth = await token(interactive)
  await writeFile(auth, await sealWithKey(db, state.key, state.salt))
  await saveState({ ...state, last: new Date().toISOString(), digest: sum })
}

export async function enableDrive(password) {
  const state = await backupKey(password)
  await upload(state, true)
}

export async function backupNow() {
  const state = await driveState()
  if (state) await upload(state, true)
}

// מוריד ופותח. לא משנה כלום במכשיר עד שמאשרים.
export async function readDriveBackup(password) {
  const auth = await token(true)
  const file = await findFile(auth)
  if (!file) fail('no-backup')
  const text = MOCK ? file.text : await (await request(auth, `${API}/${file.id}?alt=media`)).text()
  return { db: await openBackup(text, password), state: await backupKey(password, JSON.parse(text).salt) }
}

// אחרי שחזור ממשיכים לגבות באותה סיסמה
export const keepBackingUp = async (state, db) => saveState({ ...state, last: new Date().toISOString(), digest: await digest(db) })

// ── גיבוי אוטומטי ────────────────────────────────────────────────────────
// אף פעם לא מגבים מכשיר ריק, כדי שטלפון חדש לא ידרוס גיבוי טוב.
export async function autoBackup() {
  const state = await driveState()
  if (!state || !driveAvailable) return
  const db = await exportDb()
  if (!hasData(db) || (await digest(db)) === state.digest) return
  try { await upload(state, false) } catch { /* ננסה שוב בשינוי הבא */ }
}

export function startAutoBackup() {
  if (!driveAvailable) return () => {}
  let timer
  const later = () => { clearTimeout(timer); timer = setTimeout(autoBackup, 5000) }
  const onHide = () => { if (document.visibilityState === 'hidden') autoBackup() }
  const off = onSave(later)
  document.addEventListener('visibilitychange', onHide)
  later()
  return () => { clearTimeout(timer); off(); document.removeEventListener('visibilitychange', onHide) }
}
