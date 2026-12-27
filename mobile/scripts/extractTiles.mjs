// חותך מתוך בניית העולם של Protomaps (© OpenStreetMap) אזור קטן לקובץ pmtiles מקומי,
// כדי שהמפה תעבוד בלי רשת גם מחוץ לארץ. מוריד רק את האריחים של האזור.
// הרצה:  node scripts/extractTiles.mjs [תאריך הבנייה YYYYMMDD]
import fs from 'node:fs'
import zlib from 'node:zlib'
import { PMTiles, zxyToTileId } from 'pmtiles'

const build = process.argv[2] ?? '20261226'
const OUT = 'public/crownheights.pmtiles'
const [W, S, E, N] = [-74.03, 40.62, -73.87, 40.72] // ברוקלין, סביב קראון הייטס
const [MINZ, MAXZ] = [6, 14]

const src = new PMTiles(`https://build.protomaps.com/${build}.pmtiles`)
const meta = await src.getMetadata()

const xOf = (lng, z) => Math.floor(((lng + 180) / 360) * 2 ** z)
const yOf = (lat, z) => {
  const r = (lat * Math.PI) / 180
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z)
}

const jobs = []
for (let z = MINZ; z <= MAXZ; z++)
  for (let x = xOf(W, z); x <= xOf(E, z); x++)
    for (let y = yOf(N, z); y <= yOf(S, z); y++) jobs.push({ z, x, y, id: zxyToTileId(z, x, y) })
jobs.sort((a, b) => a.id - b.id)

const tiles = []
for (let i = 0; i < jobs.length; i += 6) {
  const batch = await Promise.all(jobs.slice(i, i + 6).map(async (j) => {
    const t = await src.getZxy(j.z, j.x, j.y) // מוחזר לאחר פריסה
    return t ? { id: j.id, data: zlib.gzipSync(Buffer.from(t.data), { level: 9 }) } : null
  }))
  tiles.push(...batch.filter(Boolean))
}

// ── כתיבת PMTiles גרסה 3 (תיקייה אחת, ללא עלים) ──
const varints = []
const put = (n) => {
  while (n >= 0x80) { varints.push((n % 0x80) | 0x80); n = Math.floor(n / 0x80) }
  varints.push(n)
}
put(tiles.length)
let last = 0
for (const t of tiles) { put(t.id - last); last = t.id }
for (let i = 0; i < tiles.length; i++) put(1) // runLength
for (const t of tiles) put(t.data.length)
let offset = 0
for (let i = 0; i < tiles.length; i++) {
  put(i === 0 ? 1 : 0) // 0 = צמוד לאריח הקודם
  offset += tiles[i].data.length
}

const root = zlib.gzipSync(Buffer.from(varints))
const json = zlib.gzipSync(Buffer.from(JSON.stringify(meta)))
if (127 + root.length > 16384) throw new Error('התיקייה גדולה מדי — צריך תיקיות עלים')

const h = Buffer.alloc(127)
h.write('PMTiles', 0)
h.writeUInt8(3, 7)
const u64 = (at, v) => h.writeBigUInt64LE(BigInt(v), at)
const rootAt = 127
const jsonAt = rootAt + root.length
const dataAt = jsonAt + json.length
u64(8, rootAt); u64(16, root.length)
u64(24, jsonAt); u64(32, json.length)
u64(40, dataAt); u64(48, 0)
u64(56, dataAt); u64(64, offset)
u64(72, tiles.length); u64(80, tiles.length); u64(88, tiles.length)
h.writeUInt8(1, 96) // clustered
h.writeUInt8(2, 97) // gzip לתיקיות
h.writeUInt8(2, 98) // gzip לאריחים
h.writeUInt8(1, 99) // mvt
h.writeUInt8(MINZ, 100); h.writeUInt8(MAXZ, 101)
const e7 = (at, v) => h.writeInt32LE(Math.round(v * 1e7), at)
e7(102, W); e7(106, S); e7(110, E); e7(114, N)
h.writeUInt8(13, 118); e7(119, (W + E) / 2); e7(123, (S + N) / 2)

fs.writeFileSync(OUT, Buffer.concat([h, root, json, ...tiles.map((t) => t.data)]))
console.log(`${tiles.length}/${jobs.length} tiles, ${(fs.statSync(OUT).size / 1024 / 1024).toFixed(1)} MB → ${OUT}`)
