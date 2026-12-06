import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Protocol } from 'pmtiles'
import { layers, namedTheme } from 'protomaps-themes-base'
import { api } from '../lib/api'
import { useApp } from '../AppState'
import { hebrewDayZmanim, onahNow } from '../lib/zmanimDay'
import Icon from '../ui/Icon'
import MikvaCard from '../ui/MikvaCard'
import NearbyList from '../ui/NearbyList'
import ChabadLogo from '../ui/ChabadLogo'
import { hasBorChabad, supervisionKind, supervisorsOf, SUPERVISION_COLOR } from '../lib/supervision'
import Waterline from '../ui/Waterline'
import { searchAddress, townKey } from '../lib/geocode'

// ── מפה אופליין מלאה ─────────────────────────────────────────────────────────
// רקע: קובץ וקטורי (PMTiles) של ישראל מוטמע במכשיר (public/israel.pmtiles),
// מוצג ע"י MapLibre עם סגנון Protomaps, גליפים מוטמעים (public/glyphs), ותוסף
// RTL מקומי לעברית. אין שום קריאת רשת — הכול על המכשיר.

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

// פרוטוקול pmtiles — פעם אחת.
let pmtilesReady = false
function ensurePmtiles() {
  if (pmtilesReady) return
  const protocol = new Protocol()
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

const ISRAEL_BOUNDS = [[34.1, 29.4], [35.95, 33.4]]
const AREA_KM = 5 // "באזור" של כתובת שחיפשו

function toGeoJSON(list) {
  return {
    type: 'FeatureCollection',
    features: list.map((m) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [m.lng, m.lat] },
      properties: { ...m, kind: supervisionKind(m) },
    })),
  }
}

// מרחק בקילומטרים בקו אווירי
function distanceKm(a, b) {
  const r = Math.PI / 180
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  const y = (b.lat - a.lat) * r
  return Math.hypot(x, y) * 6371
}

export default function Mikvaot() {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const [mapReady, setMapReady] = useState(false)
  const [mikvas, setMikvas] = useState([])
  const [cities, setCities] = useState([])
  const [city, setCity] = useState('')
  const [q, setQ] = useState('')
  const [only, setOnly] = useState('all') // all | chabad | center | bor
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null) // המקווה שנפתח לו כרטיס
  const closeCard = useCallback(() => setSelected(null), [])
  const [me, setMe] = useState(null)          // המיקום של המשתמשת, אחרי שלחצה
  const [nearOpen, setNearOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState(null)
  const meMarker = useRef(null)
  const [place, setPlace] = useState(null)       // כתובת שנבחרה מהחיפוש
  const [places, setPlaces] = useState(null)     // כמה התאמות לכתובת — לבחירה
  const [searching, setSearching] = useState(false)
  const [addrError, setAddrError] = useState(null)
  const [areaOpen, setAreaOpen] = useState(true)
  const placeMarker = useRef(null)
  const dockRef = useRef(null)
  const focused = useRef(false)                  // המפה התקרבה לתוצאות
  const asked = useRef('')                       // הטקסט של החיפוש האחרון

  // צבע השמיים לפי העונה הנוכחית (כמו בשאר המסכים)
  const { location, now, todayHD } = useApp()
  const { lat, lng, tz } = location ?? { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }
  const z = useMemo(() => hebrewDayZmanim(todayHD, lat, lng, tz), [todayHD, lat, lng, tz])
  const sky = onahNow(z, now)?.period === 'day' ? 'day' : 'night'

  // טעינת נתוני המקוואות (אופליין)
  useEffect(() => {
    Promise.all([api.getMikvas({ withCoords: 1 }), api.getMikvaCities()])
      .then(([m, c]) => {
        setMikvas(m)
        setCities(c)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    // כשנבחרה כתובת, הטקסט בשורה הוא הכתובת ולא סינון
    const needle = place ? '' : q.trim().toLowerCase()
    return mikvas.filter((m) => {
      if (city && m.city !== city) return false
      if (only === 'bor' && !hasBorChabad(m)) return false
      if ((only === 'chabad' || only === 'center') && !supervisorsOf(m).includes(only)) return false
      if (needle) {
        const hay = `${m.name} ${m.address} ${m.city}`.toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [mikvas, city, q, only, place])

  const nearby = useMemo(() => (me
    // נקודה שמוקמה לפי יישוב בלבד יושבת במרכז העיר, ולכן אין לה מרחק אמיתי
    ? filtered.filter((m) => m.geoPrecision !== 'city').map((m) => ({ m, km: distanceKm(me, m) })).sort((a, b) => a.km - b.km).slice(0, 6)
    : []), [me, filtered])

  // כל מה שבאזור הכתובת: עד AREA_KM, ואם כמעט אין — הקרובים ביותר. ובנוסף
  // מקוואות באותו יישוב שאין להם מיקום מדויק.
  const area = useMemo(() => {
    if (!place) return null
    const ranked = filtered.filter((m) => m.geoPrecision !== 'city')
      .map((m) => ({ m, km: distanceKm(place, m) })).sort((a, b) => a.km - b.km)
    const within = ranked.filter((x) => x.km <= AREA_KM)
    const close = within.length >= 3 ? within : ranked.slice(0, 6)
    const town = townKey(place.town)
    const sameTown = town
      ? filtered.filter((m) => m.geoPrecision === 'city' && townKey(m.city) === town).map((m) => ({ m, km: null }))
      : []
    const summary = within.length >= 3
      ? `${within.length} מקוואות עד ${AREA_KM} ק״מ`
      : within.length
        ? `רק ${within.length === 1 ? 'אחד' : within.length} עד ${AREA_KM} ק״מ, ומוצגים גם הבאים בתור`
        : `אין מקווה עד ${AREA_KM} ק״מ, מוצגים הקרובים ביותר`
    return { close, items: [...close, ...sameTown], summary }
  }, [place, filtered])

  function clearAddress() {
    asked.current = ''
    setPlace(null)
    setPlaces(null)
    setAddrError(null)
    setSearching(false)
    placeMarker.current?.remove()
  }

  function changeQuery(value) {
    clearAddress()
    setQ(value)
  }

  function pickPlace(p) {
    setPlaces(null)
    setCity('')
    setSelected(null)
    setNearOpen(false)
    setAreaOpen(true)
    setPlace(p)
  }

  async function findAddress(e) {
    e?.preventDefault()
    const text = q.trim()
    if (text.length < 3 || searching) return
    document.activeElement?.blur() // סגירת המקלדת
    clearAddress()
    asked.current = text
    setSearching(true)
    try {
      const found = await searchAddress(text)
      if (asked.current !== text) return // בינתיים הטקסט השתנה
      if (!found.length) setAddrError('לא מצאנו את הכתובת. נסי לכתוב רחוב, מספר ועיר.')
      else if (found.length === 1) pickPlace(found[0])
      else setPlaces(found)
    } catch (err) {
      if (asked.current === text) setAddrError(err.message)
    } finally {
      if (asked.current === text) setSearching(false)
    }
  }

  // סיכה בכתובת, והמפה מכוונת כך שהכתובת והסביבה נראות מעל הרשימה
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || !place || !area) return
    if (!placeMarker.current) {
      const el = document.createElement('div')
      el.className = 'mk-place'
      el.setAttribute('aria-label', 'הכתובת שחיפשת')
      placeMarker.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
    }
    placeMarker.current.setLngLat([place.lng, place.lat]).addTo(map)
    const t = setTimeout(() => {
      map.resize()
      const box = new maplibregl.LngLatBounds()
      box.extend([place.lng, place.lat])
      area.close.slice(0, 12).forEach(({ m }) => box.extend([m.lng, m.lat]))
      const { clientWidth: w, clientHeight: h } = map.getContainer()
      const list = dockRef.current?.querySelector('.mk-near[data-area]')?.offsetHeight ?? 0
      const wide = window.innerWidth >= 1000
      const padding = wide
        ? { top: 60, bottom: 60, left: 50, right: Math.min(400, Math.round(w * 0.55)) }
        : { top: 52, left: 40, right: 40, bottom: Math.min(list + 52, Math.round(h * 0.65)) }
      map.fitBounds(box, { padding, maxZoom: 15, duration: 700 })
      focused.current = true
    }, 80)
    return () => clearTimeout(t)
  }, [place, area, areaOpen, mapReady])

  // "המיקום שלי": מבקש הרשאה, מסמן על המפה ומציג את הקרובים
  function locate() {
    if (place) { clearAddress(); setQ('') }
    setLocError(null)
    if (!navigator.geolocation) { setLocError('המכשיר לא תומך באיתור מיקום'); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setMe(here)
        setNearOpen(true)
        const map = mapRef.current
        if (!map) return
        if (!meMarker.current) {
          const el = document.createElement('div')
          el.className = 'mk-me'
          el.setAttribute('aria-label', 'המיקום שלי')
          meMarker.current = new maplibregl.Marker({ element: el })
        }
        meMarker.current.setLngLat([here.lng, here.lat]).addTo(map)
        map.easeTo({ center: [here.lng, here.lat], zoom: 13, duration: 700, offset: [0, -130] })
      },
      (err) => {
        setLocating(false)
        setLocError(err?.code === 1 ? 'לא ניתנה הרשאה למיקום. אפשר לאשר בהגדרות הדפדפן או הטלפון.' : 'לא הצלחנו לאתר את המיקום. בדקי שהמיקום פעיל ונסי שוב.')
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  function pickNearby(m) {
    setSelected(m)
    mapRef.current?.easeTo({ center: [m.lng, m.lat], zoom: 15, duration: 700 })
  }

  // אתחול המפה — פעם אחת
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return
    ensureRTL()
    ensurePmtiles()
    ensureGlyphs()

    let map
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: {
          version: 8,
          glyphs: 'glyphs-local://{fontstack}/{range}',
          sources: {
            protomaps: {
              type: 'vector',
              url: 'pmtiles://israel.pmtiles',
              attribution: '© OpenStreetMap',
            },
          },
          layers: layers('protomaps', MAP_THEME, { lang: 'he' }),
        },
        bounds: ISRAEL_BOUNDS,
        fitBoundsOptions: { padding: 12 },
        minZoom: 6,
        maxZoom: 16,
        attributionControl: { compact: true },
      })
    } catch (e) {
      setError('שגיאה בטעינת המפה: ' + e.message)
      return
    }
    mapRef.current = map
    if (typeof window !== 'undefined') window.__map = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left')

    // סמלים שהסגנון מבקש ואינם מוטמעים (למשל townspot) — תמונה שקופה, בלי אזהרות
    map.on('styleimagemissing', (e) => {
      if (!map.hasImage(e.id)) map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) })
    })

    map.on('error', (e) => {
      // לא מפילים את המסך על שגיאת אריח בודד
      console.warn('map error', e?.error?.message || e)
    })

    map.on('load', () => {
      map.addSource('mikvas', {
        type: 'geojson',
        data: toGeoJSON([]),
        cluster: true,
        clusterRadius: 50,
        clusterMaxZoom: 12,
      })
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'mikvas',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#46336a',
          'circle-opacity': 0.9,
          'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 26],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      })
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'mikvas',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Medium'],
          'text-size': 13,
        },
        paint: { 'text-color': '#ffffff' },
      })
      // טבעת סביב המקווה שנבחר
      map.addLayer({
        id: 'mikva-selected',
        type: 'circle',
        source: 'mikvas',
        filter: ['==', ['get', 'externalId'], ''],
        paint: { 'circle-color': '#f0a63a', 'circle-opacity': 0.35, 'circle-radius': 19, 'circle-stroke-width': 3, 'circle-stroke-color': '#f0a63a' },
      })
      map.addLayer({
        id: 'mikva-point',
        type: 'circle',
        source: 'mikvas',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['match', ['get', 'kind'], 'chabad', SUPERVISION_COLOR.chabad, 'center', SUPERVISION_COLOR.center, SUPERVISION_COLOR.none],
          'circle-radius': 9,
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })

      // לחיצה על אשכול → זום פנימה
      map.on('click', 'clusters', async (e) => {
        const f = map.queryRenderedFeatures(e.point, { layers: ['clusters'] })[0]
        if (!f) return
        try {
          const zoom = await map.getSource('mikvas').getClusterExpansionZoom(f.properties.cluster_id)
          map.easeTo({ center: f.geometry.coordinates, zoom })
        } catch {
          /* ignore */
        }
      })
      // לחיצה על מקווה → כרטיס מסודר (MikvaCard)
      map.on('click', 'mikva-point', (e) => {
        const f = e.features?.[0]
        if (!f) return
        setSelected(f.properties)
        map.easeTo({ center: f.geometry.coordinates, duration: 400 })
      })
      for (const layer of ['clusters', 'mikva-point']) {
        map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'))
        map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''))
      }

      setMapReady(true)
    })

    // שומר את הקנבס תואם לגודל המכולה (הכותרת והלשוניות משנות את הגובה אחרי האתחול)
    const ro = new ResizeObserver(() => map.resize())
    ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      map.remove()
      mapRef.current = null
      setMapReady(false)
    }
  }, [])

  // עדכון הסיכות בכל שינוי סינון / טעינת נתונים
  useEffect(() => {
    if (!mapReady || !mapRef.current) return
    const src = mapRef.current.getSource('mikvas')
    if (src) src.setData(toGeoJSON(filtered))
  }, [filtered, mapReady])

  // חיפוש או בחירת עיר: המפה מתמקדת בתוצאות, ובניקוי חוזרת לכל הארץ
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || place) return
    const needle = q.trim().toLowerCase()
    if (!needle && !city) {
      if (focused.current) map.fitBounds(ISRAEL_BOUNDS, { padding: 12, duration: 700 })
      focused.current = false
      return
    }
    if ((needle.length < 2 && !city) || !filtered.length) return
    // ממתינים לסוף ההקלדה
    const t = setTimeout(() => {
      // כשהחיפוש הוא שם יישוב, לא נגררים אחרי רחובות באותו שם בערים אחרות
      const inCity = needle ? filtered.filter((m) => (m.city ?? '').toLowerCase().includes(needle)) : []
      const target = inCity.length ? inCity : filtered
      const box = new maplibregl.LngLatBounds()
      target.forEach((m) => box.extend([m.lng, m.lat]))
      // שוליים לפי גובה המפה, כדי שיעבוד גם כשהמקלדת פתוחה והמפה נמוכה
      const h = map.getContainer().clientHeight
      const side = Math.min(50, Math.round(h * 0.12))
      map.fitBounds(box, { padding: { top: side, left: side, right: side, bottom: Math.min(90, Math.round(h * 0.25)) }, maxZoom: 14, duration: 700 })
      focused.current = true
    }, 450)
    return () => clearTimeout(t)
  }, [filtered, q, city, mapReady, place])

  // סימון המקווה הנבחר על המפה
  useEffect(() => {
    if (!mapReady || !mapRef.current) return
    mapRef.current.setFilter('mikva-selected', ['==', ['get', 'externalId'], selected?.externalId ?? ''])
  }, [selected, mapReady])

  return (
    <div className="hm mk" data-sky={sky} dir="rtl">
      <section className="hm-sky">
        <div className="hm-col">
          <header className="hm-bar">
            <div className="hm-brand"><b>מקוואות</b><small>{filtered.length} מוצגים</small></div>
          </header>

          <div className="mk-tools">
            <form className="mk-search" onSubmit={findAddress} role="search">
              <Icon name="search" size={19} />
              <input
                type="text"
                value={q}
                onChange={(e) => changeQuery(e.target.value)}
                enterKeyHint="search"
                placeholder="שם, עיר, או כתובת מדויקת"
                aria-label="חיפוש מקווה או כתובת"
              />
              {q && (
                <button type="button" onClick={() => changeQuery('')} aria-label="ניקוי">
                  <Icon name="x" size={18} />
                </button>
              )}
            </form>

            {q.trim().length >= 3 && !place && !places && (
              <div className="mk-addr">
                <button onClick={findAddress} disabled={searching}>
                  <Icon name="pin" size={18} stroke={2} />
                  {searching ? 'מחפש את הכתובת…' : 'חיפוש הכתובת ומה שבאזור'}
                </button>
                {addrError
                  ? <p role="alert">{addrError}</p>
                  : <p>בלחיצה, מה שכתבת נשלח לשירות הכתובות של OpenStreetMap.</p>}
              </div>
            )}

            {places && (
              <ul className="mk-places" aria-label="בחירת כתובת">
                {places.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => pickPlace(p)}><Icon name="pin" size={17} />{p.label}</button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mk-row">
              <select value={city} onChange={(e) => { if (place) { clearAddress(); setQ('') } setCity(e.target.value) }} aria-label="עיר">
                <option value="">כל הערים ({mikvas.length})</option>
                {cities.map((c) => (
                  <option key={c.city} value={c.city}>{c.city} ({c.count})</option>
                ))}
              </select>
            </div>

            {/* מקרא שהוא גם סינון */}
            <div className="mk-chips" role="group" aria-label="סינון לפי פיקוח">
              {[
                ['all', 'הכול', null],
                ['chabad', 'חב״ד', <ChabadLogo key="l" size={17} />],
                ['center', 'המרכז הארצי', <i key="i" style={{ background: SUPERVISION_COLOR.center }} />],
                ['bor', 'בור חב״ד', null],
              ].map(([key, label, mark]) => (
                <button key={key} aria-pressed={only === key} onClick={() => setOnly(only === key ? 'all' : key)}>
                  {mark}
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <Waterline />
      </section>

      <div className="mk-map">
        {error && <div className="mk-toast bad">{error}</div>}
        {loading && <div className="mk-toast">טוען מקוואות…</div>}
        <div ref={containerRef} className="mk-canvas" />

        <div className="mk-dock" ref={dockRef}>
          {locError && <p className="mk-near" role="alert">{locError}</p>}
          {!(place && areaOpen) && (
            <button className="mk-locate" onClick={locate} disabled={locating}>
              <Icon name="pin" size={19} stroke={2} />
              {locating ? 'מאתר…' : 'המיקום שלי'}
            </button>
          )}
          {place && !areaOpen && (
            <button className="mk-locate" onClick={() => setAreaOpen(true)}>
              <Icon name="list" size={19} stroke={2} />
              מה באזור הכתובת
            </button>
          )}
          {place && areaOpen && area && (
            <NearbyList
              area items={area.items} onPick={pickNearby} onClose={() => setAreaOpen(false)}
              title={`ליד ${place.label}`}
              summary={place.approx ? `${area.summary}. מספר הבית לא נמצא, המיקום לפי הרחוב` : area.summary}
            />
          )}
          {!place && me && nearOpen && <NearbyList items={nearby} onPick={pickNearby} onClose={() => setNearOpen(false)} />}
        </div>
      </div>

      {selected && <MikvaCard mikva={selected} onClose={closeCard} />}
    </div>
  )
}
