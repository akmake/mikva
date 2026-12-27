// בונה את נתוני המקוואות של האפליקציה:
//  0. מרענן את מקוואות mikvaot.co.il לפי האיסוף העדכני: פיקוח, שעות, בלנית, ומקוואות חדשים.
//  1. משלים שדות ריקים (טלפון / איש קשר / שעות / שירותים) מרשומה תואמת באיסוף taharat.org.il.
//  2. מוסיף מקוואות מ-taharat.org.il שאינם ברשימה.
// פרט לשעות מהאתר העדכני, שום ערך קיים אינו נדרס. הרצה: node scripts/mergeMikvaot.cjs [--dry]
const fs = require('fs')
const path = require('path')
const APP = path.join(__dirname, '../src/data/mikvaot.json')
const BASE = path.join(__dirname, '../design-backup/mikvaot.original.json')
const SITE = path.join(__dirname, 'data/mikvaot-co-il-2026-12-03.json')
const SRC = path.join(__dirname, '../../server/data/backup_mikvas_2026-07-09T10-49-22-111Z.json')
const SITE_DATE = '2026-12-03'

if (!fs.existsSync(BASE)) fs.copyFileSync(APP, BASE) // תמיד ממזגים מהמקור, כדי שהרצה חוזרת תהיה זהה
const original = JSON.parse(fs.readFileSync(BASE, 'utf8'))
const site = JSON.parse(fs.readFileSync(SITE, 'utf8'))
const raw = JSON.parse(fs.readFileSync(SRC, 'utf8'))
const other = Array.isArray(raw) ? raw : Object.values(raw)[0]

const phonesIn = (...f) => (f.join(' ').replace(/[-‎‏]/g, '').match(/0\d{8,9}/g) ?? [])
const hasPhone = (s) => phonesIn(String(s ?? '')).length > 0 || /\d{7}/.test(String(s ?? '').replace(/-/g, ''))
const norm = (s) => String(s ?? '').replace(/["'׳״”“.,\-()]/g, ' ').replace(/מקוו?ה|חבד|חב ד/g, ' ').replace(/\s+/g, ' ').trim()
const meters = (a, b) => {
  const R = 6371000, r = Math.PI / 180
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  const y = (b.lat - a.lat) * r
  return Math.hypot(x, y) * R
}
const street = (s) => norm(s).replace(/רחוב|רח|שכונת|שכ/g, ' ').replace(/\s+/g, ' ').trim()
const houseNo = (s) => String(s ?? '').match(/\d+/)?.[0] ?? ''

// ── 0. האתר העדכני של mikvaot.co.il ─────────────────────────────────────────
const clean = (t) => String(t ?? '').replace(/^Answer:|-->|views:\s*\d*/g, '').trim()
const line = (t, re) => t.match(re)?.[1].trim() ?? ''

function siteHours(t) {
  const block = t.match(/שעות פתיחה\s*:?([\s\S]*?)(?=סטנדרטים ופיקוח|$)/)?.[1] ?? ''
  return block.split('\n').map((s) => s.trim()).filter(Boolean)
    .map((s) => s.replace(/^(חורף|קיץ|ערש שבת \/ חג|ערב שבת \/ חג|מוצ"ש ?\/ ?חג)\s*[-:]?\s*/, (_, k) => {
      const label = k.startsWith('ער') ? 'ערב שבת' : k.startsWith('מוצ') ? 'מוצ"ש' : k
      return `${label}: `
    }))
    .join('. ')
    .replace(/\.\.+/g, '.')
}

function fromSite(x) {
  const t = clean(x.text)
  const name = line(t, /שם הבלנית\s*:?[ ]*([^\n]*)/)
  const mobile = line(t, /(?:נייד בלנית|בלניות|בלנית)\s*:?[ ]*([^\n]*)/)
  return {
    address: line(t, /כתובת[^:\n]*:[ ]*([^\n]*)/),
    phone: line(t, /טלפון במקוו?ה\s*:?[ ]*([^\n]*)/),
    contact: [name && !mobile.includes(name) ? name : '', mobile].filter(Boolean).join(' '),
    openingHours: siteHours(t),
    // פיקוח נקבע רק כשהאתר כותב אותו במפורש (בשורת הסטנדרטים או בכותרת)
    chabad: /סטנדרטים ופיקוח[^\n]*מרכז מקוואות חב/.test(t) || /בפיקוח[^\n]*מרכז מקוואות חב/.test(x.title),
  }
}

const siteById = new Map(site.map((x) => [x.id, x]))
const refreshed = { chabad: 0, hours: 0, contact: 0, phone: 0, newListings: 0 }
const base = original.map((m) => {
  const supervisors = m.supervised ? ['center'] : []
  const x = siteById.get(String(m.externalId))
  if (!x) return { ...m, supervisors, source: 'mikvaot.co.il' }
  const s = fromSite(x)
  const out = { ...m, supervisors, source: 'mikvaot.co.il', sourceDate: SITE_DATE }
  if (s.chabad) { supervisors.push('chabad'); refreshed.chabad++ }
  out.supervised = supervisors.length > 0
  if (s.openingHours) { out.openingHours = s.openingHours; refreshed.hours++ }
  if (!hasPhone(m.phone) && hasPhone(s.phone)) { out.phone = s.phone; refreshed.phone++ }
  if (!hasPhone(m.contact) && hasPhone(s.contact)) { out.contact = s.contact; refreshed.contact++ }
  return out
})

// מקוואות שנוספו לאתר ואינם ברשימה. כשאין באתר קואורדינטות — מיקום משוער ביישוב.
const NEW_PLACES = { 4748: { city: 'מושבת כנרת', lat: 32.7222, lng: 35.5655 } }
for (const x of site) {
  if (original.some((m) => String(m.externalId) === x.id)) continue
  const s = fromSite(x), place = NEW_PLACES[x.id]
  if (!place) { console.warn('מקווה חדש בלי מיקום, לא נוסף:', x.title); continue }
  base.push({
    externalId: Number(x.id), name: x.title.replace(/^מקוו?ה\s+/, '').split(' - ')[0], city: place.city,
    address: s.address, phone: s.phone, contact: s.contact, openingHours: s.openingHours, services: '',
    supervisors: s.chabad ? ['chabad'] : [], supervised: s.chabad, geoPrecision: 'city', lat: place.lat, lng: place.lng,
    waze: '', googleMaps: '', source: 'mikvaot.co.il', sourceDate: SITE_DATE,
  })
  refreshed.newListings++
}

// ── 1. השלמה מ-taharat.org.il ───────────────────────────────────────────────
// מספר טלפון שמופיע ביותר מרשומה אחת (מוקד / תא קולי) אינו מזהה מקווה
const phoneCount = {}
other.forEach((o) => new Set(phonesIn(o.phone, o.contact)).forEach((p) => { phoneCount[p] = (phoneCount[p] ?? 0) + 1 }))

function sameCity(a, b) {
  const x = norm(a.city), y = norm(b.city)
  return !!x && !!y && (x === y || x.includes(y) || y.includes(x))
}

function matchScore(m, o) {
  if (!sameCity(m, o)) return 0
  if (phonesIn(m.phone, m.contact).some((p) => phoneCount[p] === 1 && phonesIn(o.phone, o.contact).includes(p))) return 3
  const sm = street(m.address), so = street(o.address)
  const no = houseNo(m.address)
  const words = sm.split(' ').filter((w) => w.length > 2 && !/^\d+$/.test(w) && !norm(m.city).includes(w))
  if (no && no === houseNo(o.address) && words.some((w) => so.includes(w))) return 2
  if (m.lat && o.lat && o.geoPrecision === 'exact' && meters(m, o) < 60) return 1
  return 0
}

const used = new Set()
const filled = { phone: 0, contact: 0, openingHours: 0, services: 0 }
const merged = base.map((m) => {
  const hits = other.map((o) => [matchScore(m, o), o]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0])
  if (!hits.length) return m
  const o = hits[0][1]
  hits.forEach(([, h]) => used.add(h))
  const out = { ...m }
  if (o.supervised && !out.supervisors.includes('center')) out.supervisors = ['center', ...out.supervisors]
  out.supervised = out.supervisors.length > 0
  const added = []
  for (const k of ['phone', 'contact', 'openingHours', 'services']) {
    const empty = k === 'phone' ? !hasPhone(out.phone) : !String(out[k] ?? '').trim()
    if (empty && String(o[k] ?? '').trim()) { out[k] = o[k].trim(); filled[k]++; added.push(k) }
  }
  if (added.length) out.filledFrom = { source: 'taharat.org.il', url: o.url, fields: added, date: String(o.scrapedAt).slice(0, 10) }
  return out
})

// ── 2. מקוואות שאינם ברשימה ─────────────────────────────────────────────────
const extra = []
for (const o of other) {
  if (used.has(o)) continue
  const dup = merged.some((m) => sameCity(m, o) && (
    (o.geoPrecision === 'exact' && m.lat && meters(m, o) < 40) ||
    (phonesIn(m.phone).some((p) => phonesIn(o.phone).includes(p)) && norm(m.name) === norm(o.name))
  ))
  if (dup) continue
  extra.push({
    externalId: `t${o.externalId}`, name: o.name, city: o.city, address: o.address,
    phone: o.phone ?? '', contact: o.contact ?? '', openingHours: o.openingHours ?? '', services: o.services ?? '',
    supervised: !!o.supervised, supervisors: o.supervised ? ['center'] : [], geoPrecision: o.geoPrecision, lat: o.lat, lng: o.lng,
    waze: o.waze ?? '', googleMaps: o.googleMaps ?? '',
    source: 'taharat.org.il', sourceUrl: o.url, sourceDate: String(o.scrapedAt).slice(0, 10),
  })
}

// נקודות זהות (למשל כמה מקוואות על מרכז העיר) — מפזרים מעט כדי שאפשר יהיה ללחוץ על כל אחת
const at = {}
for (const m of [...merged, ...extra]) {
  if (!m.lat) continue
  const k = `${m.lat.toFixed(5)},${m.lng.toFixed(5)}`
  const n = (at[k] = (at[k] ?? 0) + 1) - 1
  if (n && m.source === 'taharat.org.il') {
    const ang = n * 2.4, d = 0.00035 * Math.sqrt(n)
    m.lat = +(m.lat + d * Math.sin(ang)).toFixed(7)
    m.lng = +(m.lng + d * Math.cos(ang)).toFixed(7)
  }
}

const all = [...merged, ...extra]
// ── 3. מקוואות שנשארו בלי פרטים ─────────────────────────────────────────────
// א. רשומות חב״ד ריקות שיש ב-taharat רשומה באותו רחוב ובאותו יישוב (העמודים נבדקו ברשת ב-4.12.2026).
//    ההתאמה היא לפי רחוב בלבד, ולכן הכרטיס מציין זאת.
const SAME_STREET = { 3277: 1045, 3270: 881, 3268: 1026, 3263: 937, 3012: 1039 }
for (const [id, tid] of Object.entries(SAME_STREET)) {
  const m = all.find((x) => String(x.externalId) === id)
  const o = other.find((x) => x.externalId === tid)
  if (!m || !o) continue
  const fields = ['phone', 'contact', 'openingHours', 'services'].filter((k) => !String(m[k] ?? '').trim() && String(o[k] ?? '').trim())
  fields.forEach((k) => { m[k] = o[k].trim() })
  m.filledFrom = { source: 'taharat.org.il', url: o.url, fields, date: '2026-12-04', sameStreet: o.address }
}
// ב. אין באף מקור טלפון של המקווה: מספר של גוף מקומי, מתוך האתר הרשמי שלו. מוצג בנפרד ובשמו.
const LOCAL_OFFICE = {
  t16: ['מפקחת המקוואות, מועצה אזורית מטה יהודה', '052-3317053', 'https://m-yehuda.org.il/%D7%9E%D7%97%D7%9C%D7%A7%D7%AA-%D7%93%D7%AA/'],
  t25: ['המועצה הדתית מטה בנימין', '02-5913900', 'https://www.binyamin.org.il/7224/'],
  t896: ['מרכזיית מועצה אזורית עמק יזרעאל', '04-6520111', 'https://www.eyz.org.il/phonebook/'],
  t929: ['מוקד מועצה אזורית בקעת הירדן', '1208', 'http://www.jordanvalley.org.il/'],
  t988: ['מוקד מועצה אזורית בקעת הירדן (יש לוודא שהיישוב בתחומה)', '1208', 'https://www.jordanvalley.org.il/142/'],
  t1005: ['המועצה הדתית שומרון', '03-9066490', 'https://www.shomron.org.il/372/'],
  t1036: ['לשכת הרב, מועצה אזורית משגב (המספר טרם אומת)', '04-9902353', 'https://www.misgav.org.il/phonebook/'],
  3266: ['שירותי דת, מועצה אזורית גן רווה', '052-8673322', 'https://www.ganrave.org.il/19/'],
  3252: ['המועצה הדתית בית שמש', '02-9911361', 'https://www.rabanutbs.co.il/'],
}
for (const [id, [label, phone, url]] of Object.entries(LOCAL_OFFICE)) {
  const m = all.find((x) => String(x.externalId) === id)
  if (m && !hasPhone(m.phone) && !hasPhone(m.contact)) m.localOffice = { label, phone, url, date: '2026-12-04' }
}
// ג. מיקומים שגויים במקור (למשל רחוב או שכונה באותו שם בעיר אחרת). תוקנו ב-4.12.2026 מול
//    OpenStreetMap: לפי הרחוב כשנמצא, ואחרת לפי היישוב. המיקום משוער, ולכן הניווט לפי הכתובת.
const LOCATION_FIX = require('./data/location-fixes-2026-12-04.json')
const fixedAt = {}
for (const [id, { name, ...fix }] of Object.entries(LOCATION_FIX)) {
  const m = all.find((x) => String(x.externalId) === id)
  if (!m) { console.warn('תיקון מיקום לרשומה שלא קיימת:', id, name); continue }
  Object.assign(m, fix, { waze: '', googleMaps: '' }) // קישורי המקור הצביעו על הנקודה השגויה
  // כמה מקוואות על אותה נקודה: מפזרים מעט כדי שאפשר יהיה ללחוץ על כל אחת
  const k = `${m.lat},${m.lng}`
  const n = (fixedAt[k] = (fixedAt[k] ?? 0) + 1) - 1
  if (n) {
    m.lat = +(m.lat + 0.00035 * Math.sqrt(n) * Math.sin(n * 2.4)).toFixed(7)
    m.lng = +(m.lng + 0.00035 * Math.sqrt(n) * Math.cos(n * 2.4)).toFixed(7)
  }
}
const bare = all.filter((m) => !hasPhone(m.phone) && !hasPhone(m.contact) && !m.localOffice && !/[0-9]/.test(m.openingHours ?? ''))
console.log('בלי שום מספר או שעות:', bare.map((m) => m.name))

// ד. השלמות מ-25.12.2026 (בדיקת הערים החרדיות): כתובות לרשומות בלי כתובת, ומקוואות שחסרו.
const MORE = require('./data/additions-2026-12-25.json')
for (const [id, { address, from }] of Object.entries(MORE.addresses)) {
  const m = all.find((x) => String(x.externalId) === id)
  if (m && !m.address) Object.assign(m, { address, addressFrom: from })
}
for (const [id, point] of Object.entries(MORE.coords)) {
  const m = all.find((x) => String(x.externalId) === id)
  if (m && !m.lat) Object.assign(m, point, { waze: '', googleMaps: '' })
}
for (const m of MORE.add) {
  all.push({ services: '', supervised: false, supervisors: [], waze: '', googleMaps: '', source: 'mikve.net', sourceDate: '2026-12-25', ...m })
}

// חוץ לארץ: קראון הייטס, ברוקלין (מלוחות המקוואות עצמם)
all.push(...require('./data/brooklyn-2026-12-26.json'))

// שמות ערים אחידים, כדי שאותה עיר לא תופיע פעמיים בבורר
const CITY = (c) => String(c ?? '').trim().replace(/^קריית /, 'קרית ').replace(/^פתח תקוה$/, 'פתח תקווה')
all.forEach((m) => { m.city = CITY(m.city) })
const count = (f) => all.filter(f).length
console.log('רענון מהאתר:', refreshed)
console.log({ before: original.length, after: all.length, added: extra.length + refreshed.newListings, filled })
console.log({
  withPhone: count((m) => hasPhone(m.phone) || hasPhone(m.contact)), withHours: count((m) => m.openingHours), onMap: count((m) => m.lat),
  supervised: count((m) => m.supervised), chabad: count((m) => m.supervisors.includes('chabad')),
})
const sample = merged.find((m) => m.externalId === 3261)
console.log('דוגמה:', sample.name, '|', sample.openingHours)
if (!process.argv.includes('--dry')) fs.writeFileSync(APP, JSON.stringify(all))
