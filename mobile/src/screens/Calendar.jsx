import { useEffect, useMemo, useRef, useState } from 'react'
import { JewishCalendar } from 'kosher-zmanim'
import { useApp } from '../AppState'
import { cycleForDate, getDayStatus, PHASES } from '../lib/status'
import { dayLabel, DAY_LETTERS, holidayLabel, monthLabel, toHebrewYear, WEEKDAY_SHORT } from '../lib/hebrewText'
import { daysBetween, hebrewDateEquals, hebrewDateToGregorian, DOW_HE, ONAH_HE } from '../lib/hebrewCalendar'
import { hebrewDayZmanim, onahNow } from '../lib/zmanimDay'
import { TONES } from '../ui/tones'
import { api } from '../lib/api'
import Icon from '../ui/Icon'
import Waterline from '../ui/Waterline'
import { Moon, Stars } from '../ui/Sky'
import { ChafifaSheet, useChafifa } from '../sheets/Chafifa'
import { tr } from '../lib/i18n'
import { mikvehEveText } from '../lib/reminderPlan'

const JERUSALEM = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }
const GREG_MONTHS = [tr("ינואר"), tr("פברואר"), tr("מרץ"), tr("אפריל"), tr("מאי"), tr("יוני"), tr("יולי"), tr("אוגוסט"), tr("ספטמבר"), tr("אוקטובר"), tr("נובמבר"), tr("דצמבר")]

function nextMonth(year, month) {
  const leap = JewishCalendar.isJewishLeapYear(year)
  if (month === 6)  return { year: year + 1, month: 7 }
  if (month === 12) return leap ? { year, month: 13 } : { year, month: 1 }
  if (month === 13) return { year, month: 1 }
  return { year, month: month + 1 }
}
function prevMonth(year, month) {
  const leap = JewishCalendar.isJewishLeapYear(year)
  if (month === 7) return { year: year - 1, month: 6 }
  if (month === 1) return leap ? { year, month: 13 } : { year, month: 12 }
  return { year, month: month - 1 }
}

const jcOf = (hd) => {
  const jc = new JewishCalendar()
  jc.setJewishDate(hd.year, hd.month, hd.day)
  return jc
}

const hdOfGreg = (year, month, day) => {
  const jc = new JewishCalendar(new Date(year, month, day, 12))
  return { year: jc.getJewishYear(), month: jc.getJewishMonth(), day: jc.getJewishDayOfMonth() }
}

// שורות של 7, עם ריפוד null לפני ואחרי
function toWeeks(start, days) {
  const cells = [...Array(start).fill(null), ...days]
  while (cells.length % 7) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

// תאים של חודש עברי: { hd, greg, gregMonth }
function buildCells(year, month) {
  const c = new JewishCalendar()
  c.setJewishDate(year, month, 1)
  const total = c.getDaysInJewishMonth()
  const days = Array.from({ length: total }, (_, i) => {
    const hd = { year, month, day: i + 1 }
    const g = jcOf(hd).getDate()
    return { hd, greg: g.day, gregMonth: g.month }
  })
  return { weeks: toWeeks(c.getDayOfWeek() - 1, days), total }
}

// תאים של חודש לועזי (month: 0..11)
function buildGregCells(year, month) {
  const total = new Date(year, month + 1, 0).getDate()
  const days = Array.from({ length: total }, (_, i) => ({ hd: hdOfGreg(year, month, i + 1), greg: i + 1, gregMonth: month + 1 }))
  return { weeks: toWeeks(new Date(year, month, 1).getDay(), days), total }
}

// "כסלו – טבת תשפ״ז"
function hebrewRange(year, month, total) {
  const a = hdOfGreg(year, month, 1)
  const b = hdOfGreg(year, month, total)
  const name = (h) => monthLabel(h.year, h.month)
  if (a.year !== b.year) return `${name(a)} ${toHebrewYear(a.year)} – ${name(b)} ${toHebrewYear(b.year)}`
  return `${a.month === b.month ? name(a) : `${name(a)} – ${name(b)}`} ${toHebrewYear(a.year)}`
}

// "נובמבר – דצמבר 2026"
function gregRange(year, month, total) {
  const a = jcOf({ year, month, day: 1 }).getDate()
  const b = jcOf({ year, month, day: total }).getDate()
  if (a.year === b.year && a.month === b.month) return `${GREG_MONTHS[a.month - 1]} ${a.year}`
  if (a.year === b.year) return `${GREG_MONTHS[a.month - 1]} – ${GREG_MONTHS[b.month - 1]} ${a.year}`
  return `${GREG_MONTHS[a.month - 1]} ${a.year} – ${GREG_MONTHS[b.month - 1]} ${b.year}`
}

// מקרא: צבע (טון קיים) + אייקון + טקסט. n = חצי הלילה, d = חצי היום
const LEGEND = [
  { label: tr("ראייה"),      n: 'blood',       d: 'bloodMid',    icon: 'drop' },
  { label: tr("ימי המתנה"),  n: 'bloodTint',   d: 'bloodWash' },
  { label: tr("הפסק טהרה"),  n: 'bloodWash',   d: 'hefsek',      icon: 'clock' },
  { label: tr("שבעה נקיים"), n: 'countTint',   d: 'countWash' },
  { label: tr("מקווה"),      n: 'mikvehTint',  d: 'none',        icon: 'wave' },
  { label: tr("טהורה"),      n: 'tahorTint',   d: 'tahorWash' },
  { label: tr("חשש בלילה"),  n: 'concernTint', d: 'none',        icon: 'moon' },
  { label: tr("חשש ביום"),   n: 'none',        d: 'concernTint', icon: 'sun' },
  { label: tr("חשש שעבר"),   n: 'passedTint',  d: 'passedWash' },
]

// תיאור קצר של סוג היום (מהסיווג הקיים של getDayStatus, ללא חישוב חדש)
const TYPE_LABEL = {
  sighting: tr("יום ראייה"), waiting: tr("ימי המתנה"), hefsek: tr("הפסק טהרה"),
  mikveh: tr("טבילה"), mikveh_planned: tr("יום הטבילה המתוכנן"),
  concern: tr("יום חשש ווסת"), concern_passed: tr("חשש שעבר"), tahorah: tr("טהורה"), normal: tr("יום רגיל"),
}
function statusText(st, hd) {
  if (['clean', 'clean_7'].includes(st.type)) return { title: tr("יום נקי {0}", st.dayNum), sub: st.dayNum === 7 ? tr("בערב: ליל הטבילה") : tr("מתוך 7") }
  if (st.type === 'mikveh_planned') return { title: tr("ליל הטבילה"), sub: mikvehEveText(hd) }
  if (st.type === 'clean_blocked') return { title: tr("יום {0}", st.dayNum), sub: tr("הספירה נפסקה") }
  return { title: TYPE_LABEL[st.type] ?? tr("יום רגיל"), sub: null }
}
const TYPE_ICON = {
  sighting: 'drop', waiting: 'drop', hefsek: 'clock', clean: 'list', clean_7: 'list', clean_blocked: 'x',
  mikveh: 'wave', mikveh_planned: 'wave', concern: 'alert', concern_passed: 'alert', tahorah: 'check', normal: 'calendar',
}
// צבע ריבוע הסטטוס בפרטי היום
const TYPE_TONE = {
  sighting: 'blood', waiting: 'bloodTint', hefsek: 'hefsek', clean: 'countTint', clean_7: 'countTint', clean_blocked: 'blood',
  mikveh: 'mikveh', mikveh_planned: 'mikvehTint', concern: 'concernTint', concern_passed: 'passedTint', tahorah: 'tahorTint', normal: 'passedWash',
}
// סימן קטן בתא לפי סוג (בנוסף לצבע — כדי שלא להסתמך על צבע בלבד)
const CELL_MARK = { sighting: 'drop', hefsek: 'clock', mikveh: 'wave', mikveh_planned: 'wave' }
const WHITE_TEXT = ['blood', 'bloodMid', 'countDeep', 'mikveh']

export default function Calendar() {
  const {
    cycles, sightings, vesetMap, dataLoaded, effectivePhase, location, now,
    todayHD, openDay, openSettings, setViewMonth, refresh, cycle, abroad, openStats,
  } = useApp()
  const { lat, lng, tz } = location ?? JERUSALEM

  const [disp, setDisp] = useState({ year: todayHD.year, month: todayHD.month })
  // לוח לועזי: אותו תוכן, מסודר לפי החודש הלועזי
  const greg = cycle?.calendarMode === 'greg'
  const [gdisp, setGdisp] = useState(() => ({ year: now.getFullYear(), month: now.getMonth() }))
  const [sel, setSel] = useState(todayHD)
  const touch = useRef(null)
  const [prepOpen, setPrepOpen] = useState(false)
  const isCurrent = greg
    ? gdisp.year === now.getFullYear() && gdisp.month === now.getMonth()
    : disp.year === todayHD.year && disp.month === todayHD.month
  const atToday = isCurrent && hebrewDateEquals(sel, todayHD)

  // סדרת העונה הבינונית מתרחבת עד החודש הנצפה
  useEffect(() => {
    setViewMonth(greg ? hdOfGreg(gdisp.year, gdisp.month + 1, 0) : { year: disp.year, month: disp.month, day: 1 })
  }, [greg, disp, gdisp, setViewMonth])
  useEffect(() => () => setViewMonth(todayHD), [setViewMonth, todayHD])

  const { weeks, total } = useMemo(
    () => (greg ? buildGregCells(gdisp.year, gdisp.month) : buildCells(disp.year, disp.month)),
    [greg, disp, gdisp],
  )
  const title = greg ? `${GREG_MONTHS[gdisp.month]} ${gdisp.year}` : monthLabel(disp.year, disp.month)
  const subtitle = greg
    ? <span>{hebrewRange(gdisp.year, gdisp.month, total)}</span>
    : <><strong>{toHebrewYear(disp.year)}</strong><span>{gregRange(disp.year, disp.month, total)}</span></>

  // מחוג העכשיו בתא של היום, וצבע השמיים לפי העונה הנוכחית
  const z = useMemo(() => hebrewDayZmanim(todayHD, lat, lng, tz), [todayHD, lat, lng, tz])
  const onah = onahNow(z, now)

  const phase = PHASES[effectivePhase] ?? PHASES.tahorah
  // dir: 1 = החודש הבא, ‎-1 = הקודם
  const go = (dir) => {
    if (!greg) { setDisp((d) => (dir > 0 ? nextMonth : prevMonth)(d.year, d.month)); return }
    setGdisp((d) => {
      const next = new Date(d.year, d.month + dir, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }
  const backToToday = () => {
    setDisp({ year: todayHD.year, month: todayHD.month })
    setGdisp({ year: now.getFullYear(), month: now.getMonth() })
    setSel(todayHD)
  }
  // במעבר בין הלוחות נשארים על החודש של היום הנבחר
  async function setMode(mode) {
    const g = hebrewDateToGregorian(sel)
    setGdisp({ year: g.getFullYear(), month: g.getMonth() })
    setDisp({ year: sel.year, month: sel.month })
    await api.updateSettings({ calendarMode: mode })
    await refresh()
  }

  // החלקה על הלוח (כמו דפדוף בספר עברי): ימינה = החודש הבא, שמאלה = הקודם
  const onTouchStart = (e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const onTouchEnd = (e) => {
    const from = touch.current
    touch.current = null
    if (!from) return
    const dx = e.changedTouches[0].clientX - from.x
    const dy = e.changedTouches[0].clientY - from.y
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? 1 : -1)
  }

  // ── פרטי היום הנבחר ──
  const selJc = useMemo(() => jcOf(sel), [sel])
  const selSt = dataLoaded ? getDayStatus(sel, sightings, cycles, vesetMap) : null
  const selGreg = (() => {
    const g = selJc.getDate()
    return tr("{0} ב{1} {2}", g.day, GREG_MONTHS[g.month - 1], g.year)
  })()
  const selHoliday = holidayLabel(selJc, abroad)
  // ליל היום העברי הוא הערב שלפניו
  const selEvening = new Date(+hebrewDateToGregorian(sel) - 16 * 3600000)
  const selText = selSt ? statusText(selSt, sel) : null
  const selConcerns = selSt ? [
    ...selSt.nightConcerns.map((c) => ({ c, o: 'night' })),
    ...selSt.dayConcerns.map((c) => ({ c, o: 'day' })),
  ] : []
  const selTone = selSt ? TONES[TYPE_TONE[selSt.type] ?? 'passedWash'] : null
  // רשימת ההכנה לטבילה זמינה מהלוח בימי שבעה נקיים וביום הטבילה, עד שנרשמה טבילה
  const selCycle = ['clean', 'clean_7', 'mikveh_planned'].includes(selSt?.type) ? cycleForDate(cycles, sel) : null
  const prepCycle = selCycle && !selCycle.mikveDate?.actual ? selCycle : null
  const prep = useChafifa(prepCycle, refresh)

  return (
    <div className="hm cl" data-sky={onah?.period === 'day' ? 'day' : 'night'}>
      {/* ═══ השמיים: שם החודש והניווט ═══ */}
      <section className="hm-sky">
        <Stars />
        <div className="hm-col">
          <header className="hm-bar">
            <div className="hm-brand"><b>{tr("לוח שנה")}</b><small>{tr("ב״ה")}</small></div>
            <button className="hm-icon" onClick={openSettings} aria-label={tr("הגדרות")}>
              <Icon name="gear" size={22} stroke={1.5} />
            </button>
          </header>

          <nav className="cl-month" aria-label={tr("ניווט בין חודשים")}>
            <button className="cl-step" onClick={() => go(-1)} aria-label={tr("החודש הקודם")}>
              <Icon name="chevR" size={22} stroke={1.8} />
            </button>
            <div className="cl-title" aria-live="polite">
              <h1 data-greg={greg}>{title}</h1>
              <p>{subtitle}</p>
            </div>
            <button className="cl-step" onClick={() => go(1)} aria-label={tr("החודש הבא")}>
              <Icon name="chevL" size={22} stroke={1.8} />
            </button>
          </nav>

          <div className="cl-mode" role="radiogroup" aria-label={tr("סוג הלוח")}>
            {[['heb', tr("לוח עברי")], ['greg', tr("לוח לועזי")]].map(([key, label]) => (
              <button key={key} role="radio" aria-checked={(key === 'greg') === greg} onClick={() => setMode(key)}>{label}</button>
            ))}
          </div>

          <div className="cl-now">
            <p>{tr("מצב כעת:") + " "}<b>{phase.label}</b></p>
            {!atToday && <button onClick={backToToday}>{tr("חזרה להיום")}</button>}
          </div>
        </div>
        {/* קו המים — אותה שפה כמו במסך הבית */}
        <Waterline />
      </section>

      {/* ═══ הגיליון: הלוח, היום הנבחר והמקרא ═══ */}
      <main className="hm-sheet">
        <div className="hm-col">
          <section className="cl-board" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div className="cl-week cl-heads" aria-hidden="true">
              {WEEKDAY_SHORT.map((w) => <div key={w}>{w}</div>)}
            </div>

            {!dataLoaded ? (
              <div style={{ height: 320, display: 'grid', placeItems: 'center' }}>
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-rule border-t-rose" />
              </div>
            ) : (
              <div className="cl-grid" role="grid" aria-label={title}>
                {weeks.map((week, wi) => (
                  <div key={wi} className="cl-week" role="row">
                    {week.map((cell, i) => {
                      if (!cell) return <div key={i} role="gridcell" aria-hidden="true" />
                      const hd = cell.hd
                      const st = getDayStatus(hd, sightings, cycles, vesetMap)
                      const today = hebrewDateEquals(hd, todayHD)
                      const selected = hebrewDateEquals(hd, sel)
                      const nT = TONES[st.nightTone], dT = TONES[st.dayTone]
                      const white = WHITE_TEXT.includes(st.nightTone) && WHITE_TEXT.includes(st.dayTone)
                      // תא שחציו כהה וחציו בהיר: המספרים יושבים על לוחית לבנה
                      const split = WHITE_TEXT.includes(st.nightTone) !== WHITE_TEXT.includes(st.dayTone)
                      const mark = CELL_MARK[st.type]
                      const nc = st.nightConcerns.length > 0, dc = st.dayConcerns.length > 0
                      const label = `${DAY_LETTERS[hd.day]} ${monthLabel(hd.year, hd.month)}, ${cell.greg}.${cell.gregMonth} · ${statusText(st, hd).title}${nc ? tr(" · חשש בלילה") : ''}${dc ? tr(" · חשש ביום") : ''}${today ? tr(" · היום") : ''}`
                      return (
                        <button
                          key={i}
                          role="gridcell"
                          aria-selected={selected}
                          aria-label={label}
                          // לחיצה ראשונה בוחרת את היום; לחיצה על יום שכבר נבחר פותחת את הפרטים והפעולות
                          onClick={() => (selected ? openDay(hd) : setSel(hd))}
                          className="cl-day"
                          data-today={today}
                          data-white={white}
                          data-split={split}
                        >
                          {/* חצי לילה (ימין) | חצי יום (שמאל) */}
                          <span className="cl-halves">
                            <span style={{ background: nT.bg }} data-concern={nc}>
                              <Icon name="moon" size={nc ? 13 : 10} stroke={nc ? 2.4 : 1.6} style={{ color: nT.fg }} />
                              {today && onah?.period === 'night' && <i className="cl-needle" style={{ insetInlineStart: `${onah.pct}%` }} />}
                            </span>
                            <span style={{ background: dT.bg }} data-concern={dc}>
                              <Icon name="sun" size={dc ? 13 : 10} stroke={dc ? 2.4 : 1.6} style={{ color: dT.fg }} />
                              {today && onah?.period === 'day' && <i className="cl-needle" style={{ insetInlineStart: `${onah.pct}%` }} />}
                            </span>
                          </span>
                          <span className="cl-heb" data-greg={greg}>{greg ? cell.greg : DAY_LETTERS[hd.day]}</span>
                          <span className="cl-greg">
                            {greg
                              ? (hd.day === 1 ? monthLabel(hd.year, hd.month) : DAY_LETTERS[hd.day])
                              : (cell.greg === 1 || hd.day === 1 ? `${cell.greg}.${cell.gregMonth}` : cell.greg)}
                          </span>
                          {mark && <span className="cl-mark"><Icon name={mark} size={10} stroke={2.2} /></span>}
                          {/* "עברה ליל הטבילה" מוצג רק לימים שכבר הגיעו, לא לעתיד */}
                          {st.mikvehOverdue && daysBetween(hd, todayHD) >= 0 && <i className="cl-late" />}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
            <p className="cl-hint">{tr("בכל יום: חצי ימין הוא הלילה, חצי שמאל הוא היום")}</p>
          </section>

          <div className="cl-side">
            {selSt && (
              <section aria-live="polite">
                <div className="cl-sel-head">
                  <div>
                    <h2>{tr("יום {0}", DOW_HE[selJc.getDayOfWeek()])}, {dayLabel(sel.day)} {monthLabel(sel.year, sel.month)}</h2>
                    <p>{selGreg}</p>
                  </div>
                  <div className="cl-sel-side">
                    {selHoliday && <span className="cl-holiday">{selHoliday}</span>}
                    <Moon date={selEvening} size={46} tone="ink" />
                  </div>
                </div>

                <div className="hm-list">
                  <div className="hm-row">
                    <span className="hm-mark" style={{ background: selTone.bg, color: selTone.fg }}>
                      <Icon name={TYPE_ICON[selSt.type] ?? 'calendar'} size={20} stroke={1.9} />
                    </span>
                    <span className="body">
                      <span className="t">{selText.title}</span>
                      {selText.sub && <span className="s">{selText.sub}</span>}
                    </span>
                  </div>
                  {selConcerns.map(({ c, o }) => (
                    <div key={`${c.id}-${o}`} className="hm-row">
                      <span className="hm-mark" data-onah={o}><Icon name={o === 'night' ? 'moon' : 'sun'} size={20} stroke={1.9} /></span>
                      <span className="body"><span className="t">{tr("חשש") + " "}{c.label ?? tr("ווסת")}</span></span>
                      <span className="hm-onah" data-onah={o}>{ONAH_HE[o]}</span>
                    </div>
                  ))}
                  {selSt.mikvehOverdue && daysBetween(sel, todayHD) >= 0 && (
                    <div className="hm-row">
                      <span className="hm-mark" data-state="missed"><Icon name="alert" size={20} /></span>
                      <span className="body"><span className="t">{tr("עברה ליל הטבילה")}</span><span className="s">{tr("טרם נרשמה טבילה")}</span></span>
                    </div>
                  )}
                </div>

                {prepCycle && (
                  <button className="cl-prep" onClick={() => setPrepOpen(true)}>
                    <span className="ico"><Icon name={prep.done === prep.total ? 'check' : 'list'} size={22} stroke={2} /></span>
                    <span className="body">
                      <b>{tr("רשימת הכנה לטבילה")}</b>
                      <small>{prep.done}{" " + tr("מתוך") + " "}{prep.total}{" " + tr("סומנו")}</small>
                      <span className="ck-bar" style={{ display: 'block' }}><span style={{ width: `${(prep.done / prep.total) * 100}%` }} /></span>
                    </span>
                    <Icon name="chevL" size={20} />
                  </button>
                )}

                <button className="cl-open" onClick={() => openDay(sel)}>{tr("פרטים ופעולות ליום זה")}</button>
              </section>
            )}

            <button className="cl-stats" onClick={openStats}>
              <Icon name="chart" size={20} stroke={1.8} />
              <span>{tr("סטטיסטיקה של המחזורים")}</span>
              <Icon name="chevL" size={20} />
            </button>

            <section className="cl-key">
              <h3 className="hm-h">{tr("מקרא")}</h3>
              <div className="cl-legend">
                {LEGEND.map((l) => (
                  <div key={l.label}>
                    <span className="cl-swatch">
                      <span style={{ background: TONES[l.n].bg }} />
                      <span style={{ background: TONES[l.d].bg }} />
                      {l.icon && <Icon name={l.icon} size={13} stroke={2.2} style={{ color: l.n === 'blood' ? '#fff' : '#24122f' }} />}
                    </span>
                    {l.label}
                  </div>
                ))}
                <div>
                  <span className="cl-swatch dot"><i /></span>
                  {tr("עברה ליל הטבילה")}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {prepOpen && prepCycle && <ChafifaSheet cycle={prepCycle} onRefresh={refresh} onClose={() => setPrepOpen(false)} />}
    </div>
  )
}
