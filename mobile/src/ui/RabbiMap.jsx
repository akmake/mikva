import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import { createMap, ISRAEL_BOUNDS } from '../lib/mapSetup'
import { tr } from '../lib/i18n'

// מפה קטנה לרבנים ולבתי ההוראה: סיכה לכל כתובת, ולחיצה עליה פותחת את הפרטים.
export default function RabbiMap({ places, focus, me, selected, onSelect }) {
  const box = useRef(null)
  const mapRef = useRef(null)
  const markers = useRef(new Map())
  const meMarker = useRef(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    let map
    try {
      map = createMap(box.current, { bounds: ISRAEL_BOUNDS, fitBoundsOptions: { padding: 12 }, cooperativeGestures: false })
    } catch {
      setError(true)
      return undefined
    }
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left')
    setReady(true) // סיכות ומסגור לא צריכים להמתין לטעינת האריחים
    const ro = new ResizeObserver(() => map.resize())
    ro.observe(box.current)
    return () => {
      ro.disconnect()
      markers.current.clear()
      meMarker.current = null
      map.remove()
      mapRef.current = null
      setReady(false)
    }
  }, [])

  // סיכות
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    markers.current.forEach((m) => m.remove())
    markers.current.clear()
    for (const p of places) {
      if (!p.lat) continue
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'rb-pin'
      el.dataset.kind = p.kind
      el.addEventListener('click', () => onSelect(p.id))
      markers.current.set(p.id, new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(map))
      el.setAttribute('aria-label', `${p.name}, ${p.address}, ${p.city}`) // אחרי הסמן, שדורס את התווית
    }
  }, [places, ready, onSelect])

  useEffect(() => {
    markers.current.forEach((m, id) => m.getElement().toggleAttribute('data-on', id === selected))
    const p = places.find((x) => x.id === selected)
    if (p?.lat) mapRef.current?.easeTo({ center: [p.lng, p.lat], zoom: Math.max(mapRef.current.getZoom(), 14), duration: 600 })
  }, [selected, places, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !me) return
    if (!meMarker.current) {
      const el = document.createElement('div')
      el.className = 'mk-me'
      el.setAttribute('aria-label', tr("המיקום שלי"))
      meMarker.current = new maplibregl.Marker({ element: el })
    }
    meMarker.current.setLngLat([me.lng, me.lat]).addTo(map)
  }, [me, ready])

  // התמקדות בקבוצה שמוצגת (עיר שנבחרה, או הקרובים אליי)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const points = focus.points.filter((p) => p.lat)
    if (!points.length) {
      map.fitBounds(ISRAEL_BOUNDS, { padding: 12, duration: 0 })
      return
    }
    const bounds = new maplibregl.LngLatBounds()
    points.forEach((p) => bounds.extend([p.lng, p.lat]))
    map.fitBounds(bounds, { padding: 46, maxZoom: 14, duration: 0 })
  }, [focus.key, ready])

  if (error) return <p className="rb-note">{tr("המפה לא נטענה במכשיר הזה. הרשימה למטה זמינה כרגיל.")}</p>
  return <div className="rb-map" ref={box} role="region" aria-label={tr("מפת רבנים ובתי הוראה")} />
}
