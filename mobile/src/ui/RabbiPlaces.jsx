import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import data from '../data/rabbis.json'
import { navLinks } from '../lib/navLinks'
import AddRavSheet from '../sheets/AddRavSheet'
import RabbiMap from './RabbiMap'
import Icon from './Icon'
import { tr, LOCALE } from '../lib/i18n'

// "להגיע לרב": כתובות שאפשר להגיע אליהן עם בד, לפי עיר ולפי קרבה.

const DIRECTORY = 'https://afikey-mayim.co.il/rabanim/'
const PAGE = 6
const FAR_KM = 15

const dial = (n) => `tel:${n.replace(/[-\s]/g, '')}`

function km(a, b) {
  const r = Math.PI / 180
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  const y = (b.lat - a.lat) * r
  return Math.hypot(x, y) * 6371
}

const CITIES = [...new Set(data.places.map((p) => p.city))]
  .sort((a, b) => a.localeCompare(b, 'he'))
  .map((city) => ({ city, count: data.places.filter((p) => p.city === city).length }))

function Place({ p, distance, open, onOpen, isMine, onKeep, cardRef }) {
  return (
    <article className="rb-place" data-on={open || undefined} ref={cardRef}>
      <header>
        <button type="button" onClick={() => onOpen(p.id)}>
          <h3>{p.name}</h3>
          {p.who && <p className="rb-who">{p.who}</p>}
          <p className="rb-addr">{[p.address, p.area, p.city].filter(Boolean).join(', ')}</p>
        </button>
        {distance != null && <span className="rb-km">{distance < 1 ? tr("פחות מק״מ") : tr("{0} ק״מ", distance.toFixed(distance < 10 ? 1 : 0))}</span>}
      </header>

      {p.box && <p className="rb-box">{tr("אפשר להשאיר שאלה בתיבה, 24 שעות")}</p>}
      {p.hours && <p className="rb-hours"><Icon name="clock" size={15} stroke={1.8} />{p.hours}</p>}
      {p.note && <p className="rb-small">{p.note}</p>}

      <div className="rb-go">
        {navLinks(p).map((l) => (
          <a key={l.key} href={l.href} target="_blank" rel="noreferrer"><l.Logo />{l.name}</a>
        ))}
      </div>

      {[p.phone, p.mobile].filter(Boolean).map((n) => (
        <a key={n} className="rb-call" href={dial(n)}>
          <span><Icon name="phone" size={18} stroke={1.8} /></span>
          <b dir="ltr">{n}</b>
          <em>{tr("חיוג")}</em>
        </a>
      ))}

      <footer>
        {p.sourceUrl
          ? <a className="rb-source" href={p.sourceUrl} target="_blank" rel="noreferrer">{tr("מקור:") + " "}{p.sourceName}</a>
          : <span className="rb-source">{p.sourceName}</span>}
        {(p.phone || p.mobile) && (
          <button type="button" className="rb-source" onClick={() => onKeep(p)} disabled={isMine}>
            {isMine ? tr("שמור כרב שלנו") : tr("לשמור כרב שלנו")}
          </button>
        )}
      </footer>
    </article>
  )
}

export default function RabbiPlaces({ home, rav, onSaveRav }) {
  const [city, setCity] = useState('')
  const [gps, setGps] = useState(null)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [selected, setSelected] = useState(null)
  const [shown, setShown] = useState(PAGE)
  const [suggest, setSuggest] = useState(false)
  const cards = useRef(new Map())
  const fromPin = useRef(false)

  const origin = gps ?? home

  const list = useMemo(() => {
    const all = data.places
      .filter((p) => !city || p.city === city)
      .map((p) => ({ p, distance: origin && p.lat ? km(origin, p) : null }))
    return all.sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9) || a.p.city.localeCompare(b.p.city, 'he'))
  }, [city, origin?.lat, origin?.lng])

  const visible = useMemo(() => data.places.filter((p) => !city || p.city === city), [city])
  const focus = useMemo(() => ({
    key: `${city}|${origin?.lat ?? ''}|${origin?.lng ?? ''}`,
    points: city ? visible : origin ? [origin, ...list.slice(0, 3).map((x) => x.p)] : [],
  }), [city, origin?.lat, origin?.lng])

  const far = !city && origin && list[0]?.distance > FAR_KM

  const pickFromMap = useCallback((id) => {
    fromPin.current = true
    setSelected(id)
  }, [])

  // לחיצה על סיכה: מציגים את הכרטיס שלה, גם אם הוא מעבר לשורות שמוצגות
  useEffect(() => {
    if (!selected || !fromPin.current) return
    fromPin.current = false
    const at = list.findIndex((x) => x.p.id === selected)
    if (at >= shown) setShown(at + 1)
    requestAnimationFrame(() => cards.current.get(selected)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }, [selected])

  function chooseCity(value) {
    setCity(value)
    setSelected(null)
    setShown(PAGE)
  }

  function locate() {
    setLocError('')
    if (!navigator.geolocation) { setLocError(tr("המכשיר לא תומך באיתור מיקום.")); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        chooseCity('')
        setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      () => {
        setLocating(false)
        setLocError(tr("לא הצלחנו לאתר את המיקום. אפשר לבחור עיר מהרשימה."))
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  return (
    <>
      {data.places.length > 0 && (
        <>
          <div className="rb-where">
            <label>
              <span>{tr("עיר")}</span>
              <select value={city} onChange={(e) => chooseCity(e.target.value)}>
                <option value="">{tr("כל הארץ, לפי קרבה")}</option>
                {CITIES.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}
              </select>
            </label>
            <button type="button" onClick={locate} disabled={locating}>
              <Icon name="pin" size={18} stroke={1.8} />
              {locating ? tr("מאתר…") : tr("קרוב אליי")}
            </button>
          </div>
          {locError && <p className="rb-small">{locError}</p>}

          <RabbiMap places={visible} focus={focus} me={gps} selected={selected} onSelect={pickFromMap} />
        </>
      )}

      {far && <p className="rb-far">{tr("אין לנו עדיין כתובת קרובה אליך. אפשר לחפש במאגר הרבנים המלא למטה.")}</p>}
      <button type="button" className="rb-wide" onClick={() => setSuggest(true)}>
        <Icon name="plus" size={18} stroke={2} />{" " + tr("הוספת רב")}
      </button>
      {data.places.length === 0
        ? <p className="rb-far">{tr("אין עדיין רבנים ברשימה. אפשר להוסיף רב, והוא יופיע אחרי אישור.")}</p>
        : <p className="rb-tip">{tr("לפני שמגיעים מתקשרים, ומוודאים שהרב מקבל בדים ובאיזו שעה.")}</p>}

      {list.slice(0, shown).map(({ p, distance }) => (
        <Place
          key={p.id}
          p={p}
          distance={distance}
          open={selected === p.id}
          onOpen={setSelected}
          isMine={!!rav?.phone && rav.phone === (p.phone ?? p.mobile)}
          onKeep={(x) => onSaveRav({ name: x.who ?? x.name, phone: x.phone ?? x.mobile })}
          cardRef={(el) => (el ? cards.current.set(p.id, el) : cards.current.delete(p.id))}
        />
      ))}
      {list.length > shown && (
        <button type="button" className="rb-all" onClick={() => setShown(list.length)}>{tr("להציג את כל") + " "}{list.length}{" " + tr("הכתובות")}</button>
      )}

      <section className="rb-missing">
        <h2>{tr("לא מצאת רב ליד הבית?")}</h2>
        <p>{tr("לבית ההוראה אפיקי מים יש מאגר של מאות רבנים בכל הארץ, עם חיפוש לפי כתובת.")}</p>
        <a className="rb-wide" href={DIRECTORY} target="_blank" rel="noreferrer">{tr("חיפוש רב לפי כתובת")}</a>
      </section>

      {data.places.length > 0 && (
        <p className="rb-note">
          {tr("הכתובות נאספו מאתרי הגופים ב־")}{new Date(data.checked).toLocaleDateString(LOCALE)}{tr(". סיכה שנקבעה לפי רחוב בלבד היא משוערת, והניווט מתבצע לפי הכתובת.")}
        </p>
      )}

      {suggest && <AddRavSheet city={city} onClose={() => setSuggest(false)} />}
    </>
  )
}
