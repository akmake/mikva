// ── מפה אופליין: הגדרות משותפות למפת המקוואות ולמפת הרבנים ─────────────────
// רקע: קובץ וקטורי (PMTiles) של ישראל מוטמע במכשיר, גליפים מוטמעים (public/glyphs),
// ותוסף RTL מקומי לעברית. אין שום קריאת רשת.
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { PMTiles, Protocol } from 'pmtiles'
import { layers, namedTheme } from 'protomaps-themes-base'

// תוסף RTL לעברית/ערבית — פעם אחת, לפני שהמפה מרנדרת תוויות.
let rtlSet = false
function ensureRTL() {
  if (rtlSet) return
  rtlSet = true
  try {
    maplibregl.setRTLTextPlugin('mapbox-gl-rtl-text.js', true)
  } catch {
    /* כבר נטען */
  }
}

// קריאת קטע מתוך קובץ המפה. באפליקציית אנדרואיד השרת המקומי של Capacitor מחזיר
// מתחילת הקטע ועד סוף הקובץ (ולא רק את מה שביקשו), ולכן קוראים בדיוק את האורך ועוצרים.
const localSource = (url) => ({
  getKey: () => url,
  async getBytes(offset, length, signal) {
    const res = await fetch(url, { signal, headers: { range: `bytes=${offset}-${offset + length - 1}` } })
    if (!res.ok) throw new Error(`map file ${res.status}`)
    let skip = res.status === 200 ? offset : 0 // שרת שלא תומך בקטעים מחזיר מההתחלה
    const out = new Uint8Array(length)
    let got = 0
    const reader = res.body.getReader()
    while (got < length) {
      const { done, value } = await reader.read()
      if (done) break
      const from = Math.min(skip, value.length)
      skip -= from
      const part = value.subarray(from, from + length - got)
      out.set(part, got)
      got += part.length
    }
    reader.cancel().catch(() => {})
    return { data: out.buffer.slice(0, got) }
  },
})

// פרוטוקול pmtiles — פעם אחת.
let pmtilesReady = false
function ensurePmtiles() {
  if (pmtilesReady) return
  const protocol = new Protocol()
  for (const file of ['israel.pmtiles', 'crownheights.pmtiles']) protocol.add(new PMTiles(localSource(file)))
  maplibregl.addProtocol('pmtiles', protocol.tile)
  pmtilesReady = true
}

// גופני המפה: רק חלק מטווחי התווים מוטמעים. כשטווח חסר, שרת הפיתוח (והאפליקציה)
// מחזירים דף HTML או שגיאה, ואז כל האריח נכשל ונשאר ריק. לכן טווח חסר = טווח ריק.
let glyphsReady = false
function ensureGlyphs() {
  if (glyphsReady) return
  maplibregl.addProtocol('glyphs-local', async (params, abort) => {
    const path = params.url.replace('glyphs-local://', '')
    try {
      const res = await fetch(`glyphs/${path}.pbf`, { signal: abort?.signal })
      const html = (res.headers.get('content-type') ?? '').includes('text/html')
      return { data: res.ok && !html ? await res.arrayBuffer() : new ArrayBuffer(0) }
    } catch (e) {
      if (abort?.signal.aborted) throw e
      return { data: new ArrayBuffer(0) }
    }
  })
  glyphsReady = true
}

// פלטת מפה בהירה בגוון לילך, עם מים טורקיז — כמו שאר המסכים
const MAP_THEME = {
  ...namedTheme('light'),
  background: '#9fd9e2', earth: '#f6f4f8',
  park_a: '#dcefe0', park_b: '#c3e2cb', wood_a: '#d6ebda', wood_b: '#bbdcc4',
  scrub_a: '#e0eddc', scrub_b: '#cbe0c6', hospital: '#f6e2e6', industrial: '#ece8f0',
  school: '#f0eaf4', pedestrian: '#f2eff5', sand: '#f4eddc', beach: '#f6eed8',
  aerodrome: '#e9e5ee', runway: '#f8f6fa', water: '#9fd9e2', zoo: '#dcecdc', military: '#ebe7ef',
  buildings: '#e3dde9', other: '#ffffff', minor_service: '#ffffff', minor_a: '#ffffff',
  minor_b: '#ffffff', link: '#ffffff', major: '#ffffff', highway: '#ffdf9e',
  minor_service_casing: '#ddd6e4', minor_casing: '#ddd6e4', link_casing: '#ddd6e4',
  major_casing_early: '#d3cadb', major_casing_late: '#d3cadb',
  highway_casing_early: '#efc471', highway_casing_late: '#efc471',
  railway: '#a99db4', boundaries: '#b6aac1',
  waterway_label: '#ffffff', roads_label_minor: '#75667f', roads_label_minor_halo: '#ffffff',
  roads_label_major: '#54445f', roads_label_major_halo: '#ffffff',
  ocean_label: '#1d6a77', peak_label: '#6d6075',
  subplace_label: '#54445f', subplace_label_halo: '#ffffff',
  city_label: '#24122f', city_label_halo: '#ffffff',
  state_label: '#8d7f97', state_label_halo: '#ffffff', country_label: '#8d7f97',
}

export const ISRAEL_BOUNDS = [[34.1, 29.4], [35.95, 33.4]]
export const CROWN_HEIGHTS_BOUNDS = [[-74.03, 40.62], [-73.87, 40.72]]

// האם יש לנקודה מפה שמורה (כל אזור = קובץ pmtiles משלו)
export const hasOfflineMap = ({ lat, lng }) => [ISRAEL_BOUNDS, CROWN_HEIGHTS_BOUNDS]
  .some(([[w, s], [e, n]]) => lng >= w && lng <= e && lat >= s && lat <= n)

// שכבות האזור הנוסף: אותן שכבות, בלי הרקע, עם מזהים משלהן
const regionLayers = (source) => layers(source, MAP_THEME, { lang: 'he' })
  .filter((l) => l.type !== 'background')
  .map((l) => ({ ...l, id: `${source}-${l.id}` }))

export function createMap(container, options) {
  ensureRTL()
  ensurePmtiles()
  ensureGlyphs()
  const map = new maplibregl.Map({
    container,
    style: {
      version: 8,
      glyphs: 'glyphs-local://{fontstack}/{range}',
      sources: {
        protomaps: { type: 'vector', url: 'pmtiles://israel.pmtiles', attribution: '© OpenStreetMap' },
        crown: { type: 'vector', url: 'pmtiles://crownheights.pmtiles' },
      },
      layers: [...layers('protomaps', MAP_THEME, { lang: 'he' }), ...regionLayers('crown')],
    },
    minZoom: 6,
    maxZoom: 16,
    attributionControl: { compact: true },
    ...options,
  })
  // סמלים שהסגנון מבקש ואינם מוטמעים (למשל townspot) — תמונה שקופה, בלי אזהרות
  map.on('styleimagemissing', (e) => {
    if (!map.hasImage(e.id)) map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) })
  })
  map.on('error', (e) => console.warn('map error', e?.error?.message || e)) // שגיאת אריח בודד לא מפילה את המסך
  return map
}
