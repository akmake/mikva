// חיפוש כתובת מדויקת דרך Nominatim של OpenStreetMap.
// זו קריאה לרשת: היא נשלחת רק כשמבקשים "חיפוש הכתובת במפה" (לא תוך כדי הקלדה),
// ויוצא בה רק הטקסט שנכתב. תנאי השירות: לכל היותר בקשה בשנייה, ובלי השלמה אוטומטית.
// בשימוש רחב יש לעבור לשירות כתובות בתשלום או לשרת עצמאי.

const ENDPOINT = 'https://nominatim.openstreetmap.org/search'
const cache = new Map()
let lastCall = 0

async function ask(text, abroad) {
  const wait = lastCall + 1100 - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastCall = Date.now()
  const params = new URLSearchParams({
    q: text, format: 'jsonv2', addressdetails: '1', limit: '5', 'accept-language': 'he',
    // בארץ מגבילים לישראל; בחו״ל מחפשים בכל העולם
    ...(abroad ? {} : { countrycodes: 'il,ps' }),
  })
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(`${ENDPOINT}?${params}`, { signal: ctrl.signal })
    if (!res.ok) throw new Error('שירות הכתובות לא זמין כרגע. נסי שוב בעוד רגע.')
    return await res.json()
  } catch (e) {
    if (e.name === 'AbortError' || e instanceof TypeError) {
      throw new Error('חיפוש כתובת דורש חיבור לאינטרנט. בדקי את החיבור ונסי שוב.')
    }
    throw e
  } finally {
    clearTimeout(timer)
  }
}

function toPlace(row, askedNumber) {
  const a = row.address ?? {}
  const town = a.city ?? a.town ?? a.village ?? a.hamlet ?? ''
  const street = [a.road ?? a.pedestrian, a.house_number].filter(Boolean).join(' ')
  const first = street || row.name || String(row.display_name ?? '').split(',')[0]
  return {
    id: row.place_id,
    lat: Number(row.lat),
    lng: Number(row.lon),
    town,
    label: [first, town !== first ? town : ''].filter(Boolean).join(', '),
    // ביקשו מספר בית והתוצאה בלעדיו — המיקום הוא לפי הרחוב
    approx: askedNumber && !a.house_number,
  }
}

export async function searchAddress(input, abroad = false) {
  const text = input.trim().replace(/\s+/g, ' ')
  const key = `${abroad}|${text}`
  if (cache.has(key)) return cache.get(key)
  const number = text.match(/(^|\s)\d{1,4}[א-ת]?(?=\s|,|$)/)?.[0]
  let rows = await ask(text, abroad)
  // מספר בית שלא קיים במפה: מנסים שוב לפי הרחוב בלבד
  if (!rows.length && number) rows = await ask(text.replace(number, ' ').trim(), abroad)
  const seen = new Set()
  const places = rows.map((r) => toPlace(r, !!number)).filter((p) => !seen.has(p.label) && seen.add(p.label))
  cache.set(key, places)
  return places
}

// השוואת שמות יישוב בין OpenStreetMap לרשימת המקוואות
export const townKey = (name) => String(name ?? '')
  .replace(/קריית/g, 'קרית').replace(/תקווה/g, 'תקוה')
  .replace(/[\s\-־–"'״׳]/g, '')
