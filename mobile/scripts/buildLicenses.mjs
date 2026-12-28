// אוסף את רישיונות הספריות שנארזות באפליקציה אל public/licenses.txt (מוצג בהגדרות ← רישיונות).
// להריץ אחרי הוספה או עדכון של ספרייה: node scripts/buildLicenses.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
// מותקנות אבל לא מיובאות בקוד, ולכן לא נארזות
const UNUSED = new Set(['leaflet', 'react-leaflet', 'react-leaflet-cluster'])

function find(name, from) {
  for (let dir = from; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'node_modules', name)
    if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate
    if (path.dirname(dir) === dir) return null
  }
}

const found = new Map()
function walk(name, from) {
  const dir = find(name, from)
  if (!dir) return
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
  const id = `${pkg.name}@${pkg.version}`
  if (found.has(id) || pkg.name.startsWith('@types/')) return
  const file = fs.readdirSync(dir).find((f) => /^(licen[sc]e|copying)/i.test(f) && fs.statSync(path.join(dir, f)).isFile())
  const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name
  const source = (typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url) || pkg.homepage || `https://www.npmjs.com/package/${pkg.name}`
  found.set(id, {
    id,
    license: pkg.license || '',
    source,
    text: file ? fs.readFileSync(path.join(dir, file), 'utf8').trim() : author ? `Copyright (c) ${author}` : '',
  })
  for (const dep of Object.keys(pkg.dependencies ?? {})) walk(dep, dir)
}

const app = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
for (const name of Object.keys(app.dependencies)) if (!UNUSED.has(name)) walk(name, root)

const INTRO = `Open source software, fonts and map data used by this app

Fonts: Rubik (The Rubik Project Authors), Bona Nova (The Bona Nova Project Authors),
Noto Sans (The Noto Project Authors). SIL Open Font License 1.1: https://openfontlicense.org

Map data: (c) OpenStreetMap contributors, Open Database License (ODbL):
https://www.openstreetmap.org/copyright . Basemap schema: Protomaps.

Hebrew text in maps: mapbox-gl-rtl-text, (c) Mapbox, BSD 2-Clause.

kosher-zmanim is used under the GNU LGPL 3.0: https://www.gnu.org/licenses/lgpl-3.0.html
Its source code: https://github.com/BehindTheMath/KosherZmanim

Android: Capacitor (MIT), AndroidX (Apache 2.0, https://www.apache.org/licenses/LICENSE-2.0),
Google Play services (Android Software Development Kit License).
`

const list = [...found.values()].sort((a, b) => a.id.localeCompare(b.id))
const body = list.map((p) => `${'-'.repeat(60)}\n${p.id}  (${p.license})\n${p.source}\n\n${p.text}`).join('\n\n')
fs.writeFileSync(path.join(root, 'public', 'licenses.txt'), `${INTRO}\n${body}\n`)
console.log(`public/licenses.txt: ${list.length} packages, ${list.filter((p) => !p.text).length} without a licence file`)
