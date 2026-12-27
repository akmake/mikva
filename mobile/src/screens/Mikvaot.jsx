import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import { api } from '../lib/api'
import { useApp } from '../AppState'
import MikvaTabs from '../ui/MikvaTabs'
import '../styles/rabbis.css'
import { hebrewDayZmanim, onahNow } from '../lib/zmanimDay'
import Icon from '../ui/Icon'
import MikvaCard from '../ui/MikvaCard'
import NearbyList from '../ui/NearbyList'
import ChabadLogo from '../ui/ChabadLogo'
import { hasBorChabad, supervisionKind, supervisorsOf, SUPERVISION_COLOR } from '../lib/supervision'
import Waterline from '../ui/Waterline'
import { searchAddress, townKey } from '../lib/geocode'
import { createMap, ISRAEL_BOUNDS, hasOfflineMap } from '../lib/mapSetup'
import { inIsraelCoords } from '../lib/region'
import { tr, DIR } from '../lib/i18n'

// ── מפה אופליין מלאה ─────────────────────────────────────────────────────────
// רקע: קובץ וקטורי (PMTiles) של ישראל מוטמע במכשיר (public/israel.pmtiles),
// מוצג ע"י MapLibre עם סגנון Protomaps, גליפים מוטמעים (public/glyphs), ותוסף
// RTL מקומי לעברית. אין שום קריאת רשת — הכול על המכשיר.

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
  const { location, now, todayHD, abroad } = useApp()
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
      ? tr("{0} מקוואות עד {1} ק״מ", within.length, AREA_KM)
      : within.length
        ? tr("רק {0} עד {1} ק״מ, ומוצגים גם הבאים בתור", within.length === 1 ? tr("אחד") : within.length, AREA_KM)
        : tr("אין מקווה עד {0} ק״מ, מוצגים הקרובים ביותר", AREA_KM)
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
      const found = await searchAddress(text, abroad)
      if (asked.current !== text) return // בינתיים הטקסט השתנה
      if (!found.length) setAddrError(tr("לא מצאנו את הכתובת. נסי לכתוב רחוב, מספר ועיר."))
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
      el.setAttribute('aria-label', tr("הכתובת שחיפשת"))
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
    if (!navigator.geolocation) { setLocError(tr("המכשיר לא תומך באיתור מיקום")); return }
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
          el.setAttribute('aria-label', tr("המיקום שלי"))
          meMarker.current = new maplibregl.Marker({ element: el })
        }
        meMarker.current.setLngLat([here.lng, here.lat]).addTo(map)
        map.easeTo({ center: [here.lng, here.lat], zoom: 13, duration: 700, offset: [0, -130] })
      },
      (err) => {
        setLocating(false)
        setLocError(err?.code === 1 ? tr("לא ניתנה הרשאה למיקום. אפשר לאשר בהגדרות הדפדפן או הטלפון.") : tr("לא הצלחנו לאתר את המיקום. בדקי שהמיקום פעיל ונסי שוב."))
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  function pickNearby(m) {
    setSelected(m)
    mapRef.current?.easeTo({ center: [m.lng, m.lat], zoom: 15, duration: 700 })
  }

  // מקום שאין לו מפה שמורה (מחוץ לארץ ולקראון הייטס) מוצג כרשימה
  const listOnly = !place && filtered.length > 0 && filtered.every((m) => !hasOfflineMap(m))
  const offMap = listOnly || (place && !hasOfflineMap(place)) || (!place && me && nearOpen && !hasOfflineMap(me))
  const foreign = useMemo(
    () => new Set(mikvas.filter((m) => !inIsraelCoords(m)).map((m) => m.city)),
    [mikvas],
  )

  // אתחול המפה — פעם אחת
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return

    let map
    try {
      map = createMap(containerRef.current, { bounds: ISRAEL_BOUNDS, fitBoundsOptions: { padding: 12 } })
    } catch (e) {
      setError(tr("שגיאה בטעינת המפה: ") + e.message)
      return
    }
    mapRef.current = map
    if (typeof window !== 'undefined') window.__map = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left')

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
    <div className="hm mk" data-sky={sky} dir={DIR}>
      <section className="hm-sky">
        <div className="hm-col">
          <header className="hm-bar">
            <div className="hm-brand"><b>{tr("מקוואות")}</b><small>{filtered.length}{" " + tr("מוצגים")}</small></div>
            <MikvaTabs />
          </header>

          <div className="mk-tools">
            <form className="mk-search" onSubmit={findAddress} role="search">
              <Icon name="search" size={19} />
              <input
                type="text"
                value={q}
                onChange={(e) => changeQuery(e.target.value)}
                enterKeyHint="search"
                placeholder={tr("שם, עיר, או כתובת מדויקת")}
                aria-label={tr("חיפוש מקווה או כתובת")}
              />
              {q && (
                <button type="button" onClick={() => changeQuery('')} aria-label={tr("ניקוי")}>
                  <Icon name="x" size={18} />
                </button>
              )}
            </form>

            {q.trim().length >= 3 && !place && !places && (
              <div className="mk-addr">
                <button onClick={findAddress} disabled={searching}>
                  <Icon name="pin" size={18} stroke={2} />
                  {searching ? tr("מחפש את הכתובת…") : tr("חיפוש הכתובת ומה שבאזור")}
                </button>
                {addrError
                  ? <p role="alert">{addrError}</p>
                  : <p>{tr("בלחיצה, מה שכתבת נשלח לשירות הכתובות של OpenStreetMap.")}</p>}
              </div>
            )}

            {places && (
              <ul className="mk-places" aria-label={tr("בחירת כתובת")}>
                {places.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => pickPlace(p)}><Icon name="pin" size={17} />{p.label}</button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mk-row">
              <select value={city} onChange={(e) => { if (place) { clearAddress(); setQ('') } setCity(e.target.value) }} aria-label={tr("עיר")}>
                <option value="">{tr("כל הערים (")}{mikvas.length})</option>
                <optgroup label={tr("חוץ לארץ")}>
                  {cities.filter((c) => foreign.has(c.city)).map((c) => (
                    <option key={c.city} value={c.city}>{c.city} ({c.count})</option>
                  ))}
                </optgroup>
                <optgroup label={tr("ארץ ישראל")}>
                  {cities.filter((c) => !foreign.has(c.city)).map((c) => (
                    <option key={c.city} value={c.city}>{c.city} ({c.count})</option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* מקרא שהוא גם סינון */}
            <div className="mk-chips" role="group" aria-label={tr("סינון לפי פיקוח")}>
              {[
                ['all', tr("הכול"), null],
                ['chabad', tr("חב״ד"), <ChabadLogo key="l" size={17} />],
                ['center', tr("המרכז הארצי"), <i key="i" style={{ background: SUPERVISION_COLOR.center }} />],
                ['bor', tr("בור חב״ד"), null],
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
        {loading && <div className="mk-toast">{tr("טוען מקוואות…")}</div>}
        <div ref={containerRef} className="mk-canvas" />

        {offMap && (
          <div className="mk-offmap">
            <p>{tr("אין באפליקציה מפה שמורה לאזור הזה. לניווט לחצי על מקווה.")}</p>
            {listOnly && (
              <ul>
                {filtered.map((m) => (
                  <li key={m.externalId}>
                    <button onClick={() => setSelected(m)}>
                      <span><b>{m.name}</b><small dir="auto">{m.address || m.city}</small></span>
                      <Icon name="chevL" size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mk-dock" ref={dockRef}>
          {locError && <p className="mk-near" role="alert">{locError}</p>}
          {!(place && areaOpen) && (
            <button className="mk-locate" onClick={locate} disabled={locating}>
              <Icon name="pin" size={19} stroke={2} />
              {locating ? tr("מאתר…") : tr("המיקום שלי")}
            </button>
          )}
          {place && !areaOpen && (
            <button className="mk-locate" onClick={() => setAreaOpen(true)}>
              <Icon name="list" size={19} stroke={2} />
              {tr("מה באזור הכתובת")}
            </button>
          )}
          {place && areaOpen && area && (
            <NearbyList
              area items={area.items} onPick={pickNearby} onClose={() => setAreaOpen(false)}
              title={tr("ליד {0}", place.label)}
              summary={place.approx ? tr("{0}. מספר הבית לא נמצא, המיקום לפי הרחוב", area.summary) : area.summary}
            />
          )}
          {!place && me && nearOpen && <NearbyList items={nearby} onPick={pickNearby} onClose={() => setNearOpen(false)} />}
        </div>
      </div>

      {selected && <MikvaCard mikva={selected} onClose={closeCard} />}
    </div>
  )
}
