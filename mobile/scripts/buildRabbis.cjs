// בונה את src/data/rabbis.json מתוך scripts/data/rabbis-source.json ומוסיף מיקום
// לכל כתובת (Nominatim, בקשה אחת בשנייה). כתובת שכבר מוקמה לא נשלחת שוב.
// הרצה: node scripts/buildRabbis.cjs
const fs = require('fs')
const path = require('path')

const SOURCE = path.join(__dirname, 'data/rabbis-source.json')
const OUT = path.join(__dirname, '../src/data/rabbis.json')

const source = JSON.parse(fs.readFileSync(SOURCE, 'utf8'))
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).places : []
const known = new Map(old.filter((p) => p.lat).map((p) => [`${p.address}|${p.city}`, p]))

let last = 0
async function ask(q) {
  await new Promise((r) => setTimeout(r, Math.max(0, last + 1100 - Date.now())))
  last = Date.now()
  const params = new URLSearchParams({ q, format: 'jsonv2', addressdetails: '1', limit: '5', countrycodes: 'il,ps', 'accept-language': 'he' })
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { headers: { 'User-Agent': 'mikvaot-data-check/1.0' } })
  if (!res.ok) throw new Error(`Nominatim ${res.status}`)
  return res.json()
}

const plain = (s) => String(s ?? "").replace(/["'״׳\-־–\s]/g, "")
// בודקים את שם היישוב והרחוב עצמם: התאמה מעורפלת מחזירה לפעמים רחוב או עיר אחרים
function fits(row, city, street) {
  const a = row.address ?? {}
  const town = plain(a.city ?? a.town ?? a.village ?? a.hamlet)
  const road = plain(a.road ?? a.pedestrian)
  return town.includes(plain(city)) && road.includes(plain(street.replace(/^שדרות /, "")))
}

async function locate(p) {
  const number = p.address.match(/\d+/)?.[0]
  const street = p.address.replace(/\d+.*$/, "").trim()
  if (street === "מרכז מסחרי") return null // אין שם רחוב, אז לא ניחוש
  let rows = (await ask(`${p.address}, ${p.city}`)).filter((r) => fits(r, p.city, street))
  const exact = rows.find((r) => number && r.address?.house_number === number)
  if (exact) return { row: exact, precision: "exact" }
  if (!rows.length) rows = (await ask(`${street}, ${p.city}`)).filter((r) => fits(r, p.city, street))
  return rows[0] ? { row: rows[0], precision: "street" } : null
}

;(async () => {
  const places = []
  for (const p of source.places) {
    const src = source.sources[p.src]
    const { shown, src: _, ...rest } = p
    const item = { ...rest, address: shown ?? p.address, sourceName: src.name, sourceUrl: src.url }
    const cached = known.get(`${item.address}|${p.city}`)
    if (cached) Object.assign(item, { lat: cached.lat, lng: cached.lng, geoPrecision: cached.geoPrecision })
    else {
      const found = await locate(p)
      if (found) Object.assign(item, { lat: +(+found.row.lat).toFixed(6), lng: +(+found.row.lon).toFixed(6), geoPrecision: found.precision })
      console.log(p.id, p.city, p.address, '→', found ? `${found.precision}: ${found.row.display_name.slice(0, 70)}` : 'NOT FOUND')
    }
    places.push(item)
  }
  fs.writeFileSync(OUT, JSON.stringify({ checked: source.checked, places }, null, 1) + '\n')
  console.log(places.length, 'places,', places.filter((p) => p.lat).length, 'with location')
})()
