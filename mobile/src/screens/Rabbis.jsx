import { useMemo, useState } from 'react'
import { useApp } from '../AppState'
import { api } from '../lib/api'
import { hebrewDayZmanim, onahNow } from '../lib/zmanimDay'
import { RABBI_LINES, RABBI_LINES_CHECKED } from '../data/rabbiLines'
import MikvaTabs from '../ui/MikvaTabs'
import Waterline from '../ui/Waterline'
import { Stars } from '../ui/Sky'
import Icon from '../ui/Icon'
import RabbiPlaces from '../ui/RabbiPlaces'
import '../styles/rabbis.css'
import { tr, LOCALE, DIR } from '../lib/i18n'

const dial = (n) => `tel:${n.replace(/[-\s]/g, '')}`

function Line({ line }) {
  return (
    <article className="rb-line">
      <h3>{line.name}</h3>
      <p className="rb-who">{line.who}</p>

      <a className="rb-call" href={dial(line.phone)}>
        <span><Icon name="phone" size={20} stroke={1.8} /></span>
        <b dir="ltr">{line.phone}</b>
        {line.ext && <small>{tr("שלוחה") + " "}{line.ext}</small>}
        <em>{tr("חיוג")}</em>
      </a>

      {(line.short || line.whatsapp || line.sms) && (
        <div className="rb-more">
          {line.short && <a href={dial(line.short)}>{tr("חיוג מקוצר") + " "}<b dir="ltr">{line.short}</b></a>}
          {line.whatsapp && <a href={`https://wa.me/${line.whatsapp}`} target="_blank" rel="noreferrer">{tr("וואטסאפ")}</a>}
          {line.sms && <a href={`sms:${line.sms.replace(/-/g, '')}`}>SMS</a>}
        </div>
      )}
      {line.smsHint && <p className="rb-small">{line.smsHint}</p>}

      <p className="rb-hours"><Icon name="clock" size={15} stroke={1.8} />{line.hours}</p>
      <a className="rb-source" href={line.url} target="_blank" rel="noreferrer">{tr("לעמוד הרשמי")}</a>
    </article>
  )
}

// הרב שהזוג רגיל לשאול — נשמר במכשיר בלבד
function MyRav({ rav, onSave }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(rav?.name ?? '')
  const [phone, setPhone] = useState(rav?.phone ?? '')

  async function submit(e) {
    e.preventDefault()
    await onSave({ name: name.trim(), phone: phone.trim() })
    setEditing(false)
  }

  if (editing) {
    return (
      <form className="rb-mine rb-form" onSubmit={submit}>
        <label>{tr("שם הרב")}<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>{tr("טלפון")}<input type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <div>
          <button type="submit">{tr("שמירה")}</button>
          <button type="button" onClick={() => setEditing(false)}>{tr("ביטול")}</button>
        </div>
      </form>
    )
  }

  if (!rav?.phone) {
    return (
      <button className="rb-mine rb-add" onClick={() => setEditing(true)}>
        <Icon name="plus" size={20} stroke={2} />
        <span><b>{tr("הוספת הרב שלנו")}</b><small>{tr("שם וטלפון, לחיוג בלחיצה אחת")}</small></span>
      </button>
    )
  }

  return (
    <div className="rb-mine">
      <p className="rb-who">{tr("הרב שלנו")}</p>
      <h3>{rav.name || tr("הרב שלנו")}</h3>
      <a className="rb-call" href={dial(rav.phone)}>
        <span><Icon name="phone" size={20} stroke={1.8} /></span>
        <b dir="ltr">{rav.phone}</b>
        <em>{tr("חיוג")}</em>
      </a>
      <button className="rb-source" onClick={() => setEditing(true)}>{tr("עריכה")}</button>
    </div>
  )
}

export default function Rabbis() {
  const { location, now, todayHD, cycle, refresh, dataLoaded } = useApp()
  const { lat, lng, tz } = location ?? { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }
  const z = useMemo(() => hebrewDayZmanim(todayHD, lat, lng, tz), [todayHD, lat, lng, tz])
  const sky = onahNow(z, now)?.period === 'day' ? 'day' : 'night'

  const [view, setView] = useState('go') // go — להגיע לרב, call — בטלפון

  async function saveRav(rav) {
    await api.updateSettings({ rav })
    await refresh()
  }

  return (
    <div className="hm rb" data-sky={sky} dir={DIR}>
      <section className="hm-sky">
        <Stars />
        <div className="hm-col">
          <header className="hm-bar">
            <div className="hm-brand"><b>{tr("שאלת רב")}</b></div>
            <MikvaTabs />
          </header>
          <p className="rb-lead">{tr("שאלה בטהרת המשפחה? שואלים רב. אפשר להגיע אליו עם הבד, או להתקשר.")}</p>
        </div>
        <Waterline />
      </section>

      <main className="hm-col rb-body">
        <div className="rb-views" role="tablist">
          <button type="button" role="tab" aria-selected={view === 'go'} onClick={() => setView('go')}>{tr("להגיע לרב")}</button>
          <button type="button" role="tab" aria-selected={view === 'call'} onClick={() => setView('call')}>{tr("בטלפון")}</button>
        </div>

        {view === 'go' && <RabbiPlaces home={location} rav={cycle?.rav} onSaveRav={saveRav} />}

        {view === 'call' && (
          <>
            {dataLoaded && <MyRav key={cycle?.rav?.phone ?? ''} rav={cycle?.rav} onSave={saveRav} />}
            {RABBI_LINES.map((g) => (
              <section key={g.group}>
                <h2>{g.group}</h2>
                {g.items.map((line) => <Line key={line.id} line={line} />)}
              </section>
            ))}
            {RABBI_LINES.length > 0 && (
              <p className="rb-note">
                {tr("המספרים נאספו מאתרי הגופים ב־")}{new Date(RABBI_LINES_CHECKED).toLocaleDateString(LOCALE)}{tr(". שעות המענה משתנות, ולכן כדאי לוודא בעמוד הרשמי.")}
              </p>
            )}
          </>
        )}
      </main>
    </div>
  )
}
