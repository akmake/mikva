// אישור רב שהוצע: מדביקים את השורה "לאישור: {...}" מההודעה, והרב נוסף למאגר.
// הרצה: node scripts/addRabbi.cjs '{"who":"…","phone":"…","city":"…","address":"…"}'
// אחר כך: node scripts/buildRabbis.cjs (מיקום על המפה), ובנייה של גרסה חדשה.
const fs = require('fs')
const path = require('path')

;(async () => {
  const { validPhone } = await import('../src/lib/rav.js')
  const text = process.argv.slice(2).join(' ')
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
  if (!json) throw new Error('חסרה שורת ה־JSON מההודעה')
  const r = JSON.parse(json)

  if (!r.who || !r.city) throw new Error('חסר שם או עיר')
  if (!validPhone(r.phone)) throw new Error('חסר מספר טלפון תקין')
  if (!/\S.*\s\d/.test(r.address ?? '')) throw new Error('הכתובת חייבת לכלול רחוב ומספר בית')

  const file = path.join(__dirname, 'data/rabbis-source.json')
  const source = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (source.places.some((p) => p.phone === r.phone && p.address === r.address)) throw new Error('הרב כבר נמצא במאגר')

  source.sources.users = { name: 'נשלח על ידי משתמשים ואושר', url: '' }
  source.places.push({
    id: `u-${String(r.phone).replace(/\D/g, '')}-${source.places.length}`,
    city: r.city, name: r.who, who: undefined, kind: 'rav', address: r.address, phone: r.phone,
    ...(r.hours ? { hours: r.hours } : {}), ...(r.note ? { note: r.note } : {}), src: 'users',
  })
  fs.writeFileSync(file, JSON.stringify(source, null, 1) + '\n')
  console.log('נוסף:', r.who, '|', r.address, r.city)
})().catch((e) => { console.error(e.message); process.exit(1) })
