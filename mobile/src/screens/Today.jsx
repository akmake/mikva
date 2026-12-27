import { useMemo, useState } from 'react'
import { useApp } from '../AppState'
import { api } from '../lib/api'
import { daysBetween, hebrewDateEquals, ONAH_HE, DOW_HE } from '../lib/hebrewCalendar'
import {
  plannedMikvehDay, hefsekTaharaDay, bedikaWindows, hefsekWindow,
  daysUntilHefsekAllowed, currentCleanDayNumber,
} from '../lib/cycleCalculator'
import { PHASES, phaseDetailText } from '../lib/status'
import { dayLabel, monthLabel, toHebrewYear, holidayLabel, fmtRange, fmtClock, fmtTime } from '../lib/hebrewText'
import { hebrewDayZmanim, onahNow } from '../lib/zmanimDay'
import { LEVELS } from '../ui/tones'
import Icon from '../ui/Icon'
import Journey from '../ui/Journey'
import DayLine from '../ui/DayLine'
import BedikaPlan from '../ui/BedikaPlan'
import BedikaTile from '../ui/BedikaTile'
import { Moon, Sun, Stars } from '../ui/Sky'
import { ChafifaSheet, useChafifa } from '../sheets/Chafifa'
import { reminderPrefs, mikvehDayOf, husbandMessage, mikvehEvening } from '../lib/reminderPlan'
import { holyEvePlan, mikvehHolyNote, noonOf } from '../lib/holy'
import { isNative } from '../lib/nativeReminders'
import BackupSheet from '../sheets/BackupSheet'
import { tr, LOCALE } from '../lib/i18n'

const JERUSALEM = { lat: 31.7767, lng: 35.2345, tz: 'Asia/Jerusalem' }

export default function Today() {
  const {
    cycle, dataLoaded, error, refresh, cleanState, effectivePhase, vesetConcerns,
    location, now, todayCal, todayHD, openDay, openSettings, abroad,
  } = useApp()
  const { lat, lng, tz } = location ?? JERUSALEM

  const [busy, setBusy] = useState(false)
  const [chafifaOpen, setChafifaOpen] = useState(false)
  const [backupOpen, setBackupOpen] = useState(false)
  const [hefsekConfirm, setHefsekConfirm] = useState(false) // אישור לפני רישום הפסק טהרה (מונע לחיצה בטעות)
  const [mikvehMarked, setMikvehMarked] = useState(null) // תאריך הטבילה שנרשמה זה עתה (לתצוגה בגיליון)
  const chafifa = useChafifa(cycle, refresh)

  // ── תאריך ──
  const dow = todayCal.getDayOfWeek()
  const holiday = useMemo(() => holidayLabel(todayCal, abroad), [todayCal, abroad])
  const clock = fmtClock(now, tz)
  const gregorian = now.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz })

  // ── זמני היום והעונה הנוכחית ──
  const z = useMemo(() => hebrewDayZmanim(todayHD, lat, lng, tz), [todayHD, lat, lng, tz])
  const onah = onahNow(z, now)

  // ── מצב: אדום / כתום / ירוק ──
  const todayConcerns = useMemo(
    () => vesetConcerns.filter((c) => hebrewDateEquals(c.hebrewDate, todayHD) && !c.uprooted),
    [vesetConcerns, todayHD],
  )
  // החשש הקרוב אחרי היום (מוצג כשהיא טהורה)
  const nextConcern = useMemo(
    () => vesetConcerns
      .filter((c) => !c.uprooted && !c.passed && daysBetween(todayHD, c.hebrewDate) > 0)
      .sort((a, b) => daysBetween(b.hebrewDate, a.hebrewDate))[0] ?? null,
    [vesetConcerns, todayHD],
  )
  // באיזו עונה יש חשש היום (לילה / יום / יממה) — מוצג במפורש
  const concernOnahText = [...new Set(todayConcerns.map((c) => c.onah))]
    .map((o) => ONAH_HE[o]).filter(Boolean).join(tr(" ו"))
  const level = effectivePhase !== 'tahorah' ? 'red' : (todayConcerns.length ? 'amber' : 'green')
  const L = LEVELS[level]
  // הצבע נשאר לפי הרמזור; הסמל מתאר את השלב
  const flagIcon = { waiting_5_days: 'drop', waiting_hefsek: 'clock', counting_7: 'list', waiting_mikveh: 'wave', blocked: 'x' }[effectivePhase] ?? L.glyph
  const phase = PHASES[effectivePhase] ?? PHASES.tahorah
  const detail = phaseDetailText(cycle, effectivePhase, cleanState)

  // ── ספירה לאחור ──
  const countdown = useMemo(() => {
    if (effectivePhase === 'waiting_5_days' && cycle?.latestSighting) {
      const d = daysUntilHefsekAllowed(cycle.latestSighting.hebrewDate)
      return { n: d, caption: d === 0 ? tr("ניתן לעשות הפסק טהרה היום") : tr("עד שאפשר לעשות הפסק טהרה") }
    }
    if (effectivePhase === 'counting_7' && cycle?.hefsekTahara) {
      const n = currentCleanDayNumber(cycle.hefsekTahara.hebrewDate)
      if (n == null) return null
      const left = Math.max(0, 7 - n)
      return { n: left, caption: left === 0 ? tr("היום היום האחרון לספירה") : tr("עד הטבילה במקווה") }
    }
    return null
  }, [effectivePhase, cycle])

  // ── המקום בדרך (לאיור המדרגות): 1..5 המתנה · 6..12 נקיים · 13 מים · null טהורה ──
  const onset = cycle?.latestSighting?.hebrewDate
  let journeyPos = null
  if (effectivePhase === 'waiting_5_days' && onset) journeyPos = Math.min(5, Math.max(1, daysBetween(onset, todayHD) + 1))
  else if (effectivePhase === 'waiting_hefsek' || effectivePhase === 'blocked') journeyPos = 5
  else if (effectivePhase === 'counting_7' && cycle?.hefsekTahara) journeyPos = 5 + (currentCleanDayNumber(cycle.hefsekTahara.hebrewDate) ?? 7)
  else if (effectivePhase === 'waiting_mikveh') journeyPos = 13

  // ── הפסק טהרה ──
  const onsetHD = onset ?? cycle?.bleedings?.[0]?.hebrewDate ?? null
  const hefsekDayReached = onsetHD ? daysBetween(hefsekTaharaDay(onsetHD), todayHD) >= 0 : false
  const canHefsek = (effectivePhase === 'waiting_hefsek' && !cycle?.hefsekTahara && hefsekDayReached)
    || effectivePhase === 'blocked'
  const hefsekWin = canHefsek ? hefsekWindow(todayHD, lat, lng) : null

  // ── בדיקות בוקר/ערב ──
  const cleanNum = (effectivePhase === 'counting_7' && cycle?.hefsekTahara)
    ? currentCleanDayNumber(cycle.hefsekTahara.hebrewDate) : null
  const rec = cleanNum ? (cycle?.cleanDays ?? []).find((d) => d.dayNumber === cleanNum) : null
  const bw = cleanNum ? bedikaWindows(todayHD, lat, lng) : null
  const bedikaState = (done, start, end) =>
    done ? 'done' : (now >= start && now < end ? 'open' : (now >= end ? 'missed' : 'later'))
  const morning = bw ? bedikaState(rec?.morningCheck === 'clean', bw.morningStart, bw.morningEnd) : null
  const evening = bw ? bedikaState(rec?.eveningCheck === 'clean', bw.eveningStart, bw.eveningEnd) : null

  // ── תזכורות במסך הבית: בדיקה פתוחה עכשיו / מתחילה בקרוב / הוחמצה, וחלון הפסק טהרה ──
  const HOUR = 3600000
  const soon = (start) => now < start && start - now <= HOUR
  const reminders = []
  const missed = []
  if (bw) {
    for (const [type, label, state, start, end] of [
      ['morning', tr("בוקר"), morning, bw.morningStart, bw.morningEnd],
      ['evening', tr("ערב"), evening, bw.eveningStart, bw.eveningEnd],
    ]) {
      if (state === 'open') {
        reminders.push({ key: type, tone: 'now', title: tr("הגיע זמן בדיקת {0}", label),
          sub: tr("אפשר עד {0}", fmtTime(end, tz)), act: () => doBedika(type), actLabel: tr("נקייה") })
      } else if (state === 'missed') {
        missed.push(label)
      } else if (state === 'later' && soon(start)) {
        reminders.push({ key: type, tone: 'soon', title: tr("בדיקת {0} בעוד {1} דקות", label, Math.ceil((start - now) / 60000)),
          sub: tr("מ-{0} עד {1}", fmtTime(start, tz), fmtTime(end, tz)) })
      }
    }
    if (missed.length) {
      reminders.push({ key: 'missed', tone: 'late', title: tr("לא נרשמה בדיקת {0}", missed.join(tr(" ו"))),
        sub: tr("חלון הבדיקה של היום נסגר") })
    }
  }
  if (canHefsek && hefsekWin) {
    if (now >= hefsekWin.earliest && now < hefsekWin.latest) {
      reminders.push({ key: 'hefsek', tone: 'now', title: tr("אפשר לעשות הפסק טהרה"),
        sub: tr("עד {0}", fmtTime(hefsekWin.latest, tz)), act: () => setHefsekConfirm(true), actLabel: tr("אישור") })
    } else if (soon(hefsekWin.earliest)) {
      reminders.push({ key: 'hefsek', tone: 'soon', title: tr("חלון הפסק טהרה נפתח בעוד {0} דקות", Math.ceil((hefsekWin.earliest - now) / 60000)),
        sub: tr("מ-{0} עד {1}", fmtTime(hefsekWin.earliest, tz), fmtTime(hefsekWin.latest, tz)) })
    }
  }

  // ── טבילה ──
  const mikvehHD = cycle?.hefsekTahara?.hebrewDate
    ? plannedMikvehDay(cycle.hefsekTahara.hebrewDate, cleanState?.complete ? cleanState.tovelDay : 7) : null
  const mikvehDayReached = !!mikvehHD && !cycle?.mikveDate?.actual && daysBetween(mikvehHD, todayHD) >= 0
  const mikvehOverdue = !!mikvehHD && !cycle?.mikveDate?.actual && daysBetween(mikvehHD, todayHD) > 0
  const canMikveh = mikvehDayReached && onah?.period === 'night'

  async function act(fn) {
    setBusy(true)
    try { await fn(); await refresh() } catch (e) { alert(e.message) } finally { setBusy(false) }
  }
  const doBedika = (type) => act(() => api.recordBedika({
    dayNumber: cleanNum, hebrewDate: todayHD, type, result: 'clean', cycleId: cycle?._id,
  }))
  const doHefsek = () => act(() => api.recordHefsek({
    gregorianDatetime: new Date().toISOString(), hebrewDate: todayHD, cycleId: cycle?._id,
  }))
  const doMikveh = () => act(async () => {
    await api.recordMikveh({ gregorianDatetime: new Date().toISOString(), cycleId: cycle?._id })
    setMikvehMarked(new Date().toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', timeZone: tz }))
  })
  const mikvehActual = cycle?.mikveDate?.actual
  const mikvehInfo = {
    done: !!mikvehActual || !!mikvehMarked,
    doneAt: mikvehMarked ?? (mikvehActual ? new Date(mikvehActual).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', timeZone: tz }) : null),
    can: canMikveh, busy, onDo: doMikveh,
  }

  // רשימת ההכנה זמינה לאורך ספירת שבעה הנקיים (כדי להתכונן מראש) ובכל יום הטבילה
  const showPrep = ['counting_7', 'waiting_mikveh'].includes(effectivePhase) || mikvehDayReached
  const hasTasks = bw || canHefsek || mikvehDayReached || showPrep

  // ── תזכורות בטלפון, ותזכורת לבעל ליום המקווה ──
  const prefs = reminderPrefs(cycle?.reminders)
  const giftHD = prefs.husband && ['counting_7', 'waiting_mikveh'].includes(effectivePhase)
    ? mikvehDayOf(cycle, cleanState) : null
  const gift = giftHD ? husbandMessage(giftHD, prefs.husbandPhone, { lat, lng, tz, abroad }) : null
  const giftDate = gift?.day.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })

  // ── ערב שבת / חג, וליל טבילה שסמוך להם ──
  const eve = holyEvePlan({ now, location: { lat, lng }, abroad, candle: cycle?.candleMinutes })
  const upcomingHD = ['counting_7', 'waiting_mikveh'].includes(effectivePhase) ? mikvehDayOf(cycle, cleanState) : null
  const upcomingEve = upcomingHD ? mikvehEvening(upcomingHD) : null
  const daysToMikveh = upcomingEve ? Math.round((upcomingEve - noonOf(now)) / 86400000) : null
  const holyNote = daysToMikveh != null && daysToMikveh >= 0 && daysToMikveh <= 7
    ? mikvehHolyNote(upcomingEve, abroad) : null

  // ── המשפט שמתחת למצב ──
  let stateLine = detail
  if (countdown) {
    stateLine = countdown.n > 0
      ? <>{tr("עוד") + " "}<b>{countdown.n === 1 ? tr("יום אחד") : tr("{0} ימים", countdown.n)}</b> {countdown.caption}</>
      : <b>{countdown.caption}</b>
  } else if (effectivePhase === 'tahorah' && level === 'amber') {
    stateLine = <>{tr("חשש ווסת היום:") + " "}<b>{concernOnahText}</b></>
  }

  // החלון המסומן על קו היום
  const span = hefsekWin ? { start: hefsekWin.earliest, end: hefsekWin.latest }
    : bw ? { start: bw.eveningStart, end: bw.eveningEnd } : null

  return (
    <div className="hm" data-sky={onah?.period === 'day' ? 'day' : 'night'}>
      {/* ═══ השדה העליון: תאריך, שעה, מצב, והדרך אל המים ═══ */}
      <section className="hm-sky">
        <Stars />
        <div className="hm-orb">{onah?.period === 'day' ? <Sun size={58} /> : <Moon date={now} size={58} />}</div>
        <div className="hm-col">
          <header className="hm-bar">
            <div className="hm-brand"><b>{tr("טהרה")}</b><small>{tr("ב״ה")}</small></div>
            <button className="hm-icon" onClick={openSettings} aria-label={tr("הגדרות")}>
              <Icon name="gear" size={22} stroke={1.5} />
            </button>
          </header>

          <div className="hm-date">
            <div>
              <h1>{dayLabel(todayHD.day)} {monthLabel(todayHD.year, todayHD.month)}</h1>
              <p><strong>{tr("יום {0}", DOW_HE[dow])}, {toHebrewYear(todayHD.year)}</strong>{gregorian}</p>
            </div>
            <div className="hm-time">
              <b>{clock.h}:{clock.m}<i>{clock.s}</i></b>
              <span data-holiday={holiday ? 'true' : 'false'}>{holiday ?? tr("יום חול")}</span>
            </div>
          </div>

          {dataLoaded && (
            <>
              <div className="hm-state">
                <span className="hm-flag" style={{ background: L.color }}>
                  <Icon name={flagIcon} size={18} stroke={2.4} />
                </span>
                <div>
                  <h2>{phase.label}</h2>
                  {stateLine && <p>{stateLine}</p>}
                </div>
              </div>

              <Journey pos={journeyPos} stalled={effectivePhase === 'blocked'} />
              {journeyPos == null && (
                <div className="hm-calm-fill">
                  {nextConcern && (
                    <p>
                      {tr("החשש הקרוב:") + " "}<b>{dayLabel(nextConcern.hebrewDate.day)} {monthLabel(nextConcern.hebrewDate.year, nextConcern.hebrewDate.month)}, {ONAH_HE[nextConcern.onah]}</b>
                      <br />{nextConcern.label}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
          {!dataLoaded && <div style={{ height: 220 }} />}
        </div>
      </section>

      {/* ═══ הגיליון: מה קורה עכשיו ומה לעשות ═══ */}
      <main className="hm-sheet">
        <div className="hm-col">
          {error && <p className="hm-error">{error}</p>}

          {!dataLoaded ? (
            <div style={{ height: 160, display: 'grid', placeItems: 'center' }}>
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-rule border-t-rose" />
            </div>
          ) : (
            <>
              {reminders.length > 0 && (
                <div role="region" aria-label={tr("תזכורות")} aria-live="polite">
                  {reminders.map((r) => (
                    <div key={r.key} className="hm-nudge" data-tone={r.tone}>
                      <div><strong>{r.title}</strong><span>{r.sub}</span></div>
                      {r.act && <button disabled={busy} onClick={r.act}>{r.actLabel}</button>}
                    </div>
                  ))}
                </div>
              )}

              <DayLine
                night={onah?.night} day={{ start: z.dayStart, end: z.dayEnd }}
                period={onah?.period} pct={onah?.pct} now={now} tz={tz} span={span}
              />

              {(eve || holyNote) && (
                <div className="hm-holy">
                  {eve && (
                    <>
                      <div className="top">
                        <strong>{eve.title}</strong>
                        <span>{eve.candles.label} <b>{fmtTime(eve.candles.at, tz)}</b></span>
                      </div>
                      {eve.days > 1 && <p>{eve.days === 2 ? tr("יומיים רצופים") : tr("שלושה ימים רצופים")}{" " + tr("של שבת וחג. כדאי להכין מראש את מה שצריך.")}</p>}
                      {eve.eruv && <p><b>{tr("לא לשכוח עירוב תבשילין")}</b>{" " + tr("היום, לפני החג.")}</p>}
                    </>
                  )}
                  {holyNote && <p className="mk"><b>{holyNote.title}.</b> {holyNote.text}</p>}
                </div>
              )}
              {abroad && location && location.lat === JERUSALEM.lat && (
                <p className="hm-error">{tr("לא התקבל מיקום, ולכן הזמנים מחושבים לפי ירושלים. אשרי גישה למיקום.")}</p>
              )}

              <button className="hm-primary" onClick={() => openDay(todayHD)}>
                <Icon name="drop" size={20} stroke={1.9} />
                {tr("רישום ראייה")}
              </button>
              {!cycle?.latestSighting && (
                <>
                  <p className="hm-first">{tr("אחרי רישום הראייה הראשונה יופיעו כאן ימי הספירה, הבדיקות וחששות הווסת.")}</p>
                  <button type="button" className="mx-auto block min-h-[44px] text-[14px] font-bold text-rose underline underline-offset-4" onClick={() => setBackupOpen(true)}>{tr("יש לי גיבוי, לשחזר")}</button>
                </>
              )}

              {(todayConcerns.length > 0 || mikvehOverdue) && (
                <>
                  <h3 className="hm-h">{tr("לשים לב היום")}</h3>
                  <div className="hm-list">
                    {mikvehOverdue && (
                      <div className="hm-row">
                        <span className="hm-mark" data-state="missed"><Icon name="alert" size={20} /></span>
                        <span className="body"><span className="t">{tr("עברה ליל הטבילה")}</span><span className="s">{tr("טרם נרשמה טבילה")}</span></span>
                      </div>
                    )}
                    {todayConcerns.map((c) => (
                      <div key={c.id} className="hm-row">
                        <span className="hm-mark" data-onah={c.onah}>
                          <Icon name={c.onah === 'night' ? 'moon' : c.onah === 'day' ? 'sun' : 'clock'} size={21} stroke={1.8} />
                        </span>
                        <span className="body">
                          <span className="t">{tr("חשש") + " "}{c.label}</span>
                          {c.isKavua && <span className="s">{tr("וסת קבוע")}</span>}
                        </span>
                        <span className="hm-onah" data-onah={c.onah}>{ONAH_HE[c.onah]}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {hasTasks && (
                <>
                  <h3 className="hm-h">{tr("לביצוע היום")}</h3>
                  {bw && (
                    <div className="bt-pair">
                      <BedikaTile
                        when="morning" title={tr("בדיקת בוקר")} state={morning}
                        window={fmtRange(bw.morningStart, bw.morningEnd, tz)}
                        onDo={() => doBedika('morning')} busy={busy}
                      />
                      <BedikaTile
                        when="evening" title={tr("בדיקת ערב")} state={evening}
                        window={fmtRange(bw.eveningStart, bw.eveningEnd, tz)}
                        onDo={() => doBedika('evening')} busy={busy}
                      />
                    </div>
                  )}
                  <div className="hm-list">
                    {canHefsek && (
                      <div className="hm-block">
                        <div className="head">
                          <span className="hm-row-t" style={{ fontSize: 16.5, fontWeight: 500 }}>{tr("הפסק טהרה")}</span>
                          {hefsekWin && <span style={{ fontSize: 13, color: 'var(--muted)' }}>{fmtRange(hefsekWin.earliest, hefsekWin.latest, tz)}</span>}
                        </div>
                        <button className="hm-wide" data-tone="hefsek" disabled={busy} onClick={() => setHefsekConfirm(true)}>
                          <Icon name="check" size={20} stroke={2} />
                          {effectivePhase === 'blocked' ? tr("הפסק טהרה חדש") : tr("אישור הפסק טהרה")}
                        </button>
                      </div>
                    )}

                    {showPrep && (
                      <button className="hm-row" onClick={() => setChafifaOpen(true)}>
                        <span className="hm-mark" data-state={chafifa.done === chafifa.total ? 'done' : undefined}>
                          <Icon name={chafifa.done === chafifa.total ? 'check' : 'list'} size={20} />
                        </span>
                        <span className="body">
                          <span className="t">{tr("רשימת הכנה לטבילה")}</span>
                          <span className="s">{chafifa.done}{" " + tr("מתוך") + " "}{chafifa.total}{" " + tr("סומנו")}</span>
                        </span>
                        <Icon name="chevL" size={20} />
                      </button>
                    )}

                    {mikvehDayReached && (
                      <div className="hm-block">
                        {canMikveh ? (
                          <button className="hm-wide" data-tone="mikveh" disabled={busy} onClick={doMikveh}>
                            <Icon name="wave" size={20} stroke={1.8} />
                            {tr("הלכתי למקווה")}
                          </button>
                        ) : (
                          <p className="hm-hint">{tr("אישור הטבילה יהיה זמין הערב, משקיעה")}</p>
                        )}
                        <p className="hm-fine">{tr("טבילה בליל הטבילה — יש לוודא אישור/בירור עם רב במקרה של ספק")}</p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {gift && (
                <>
                  <h3 className="hm-h">{tr("לקראת המקווה")}</h3>
                  <div className="hm-list">
                    <button className="hm-row" onClick={() => window.open(gift.url, '_blank')}>
                      <span className="hm-mark"><Icon name="gift" size={20} /></span>
                      <span className="body">
                        <span className="t">{tr("תזכורת לבעל: מתנה")}</span>
                        <span className="s">{tr("שליחה בוואטסאפ עם קישור ליומן, ל")}{giftDate}</span>
                      </span>
                      <Icon name="chevL" size={20} />
                    </button>
                  </div>
                </>
              )}

              {isNative && !prefs.enabled && cycle?.latestSighting && (
                <button className="hm-first" style={{ display: 'block', width: '100%', textDecoration: 'underline' }} onClick={openSettings}>
                  {tr("התזכורות בטלפון כבויות. להפעלה בהגדרות")}
                </button>
              )}

              {bw && cycle?.hefsekTahara && (
                <>
                  <h3 className="hm-h">{tr("ימי הבדיקה")}<small>{tr("יום") + " "}{cleanNum}{" " + tr("מתוך 7")}</small></h3>
                  <BedikaPlan
                    hefsekHD={cycle.hefsekTahara.hebrewDate} cleanDays={cycle.cleanDays ?? []}
                    todayNum={cleanNum} todayMorning={morning} todayEvening={evening}
                  />
                  <div className="bp-legend">
                    <span><i style={{ background: '#2b7a5a' }} />{tr("נעשתה")}</span>
                    <span><i style={{ background: '#f0a63a' }} />{tr("פתוחה עכשיו")}</span>
                    <span><i style={{ background: '#fbe9ec', border: '1px solid #a8213f' }} />{tr("הוחמצה")}</span>
                    <span><i style={{ background: '#a8213f' }} />{tr("נמצא דם")}</span>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </main>

      {hefsekConfirm && (
        <div className="confirm-overlay" role="dialog" aria-modal="true" aria-label={tr("אישור הפסק טהרה")}>
          <div className="confirm-box">
            <h3>{tr("לאשר הפסק טהרה?")}</h3>
            <p>{tr("ההפסק יירשם עכשיו (")}{fmtTime(now, tz)}{tr(") ותתחיל ספירת שבעה הנקיים. אם לחצת בטעות, לחצי ״ביטול״.")}</p>
            <div className="confirm-actions">
              <button className="no" onClick={() => setHefsekConfirm(false)}>{tr("ביטול")}</button>
              <button className="yes" disabled={busy} onClick={async () => { await doHefsek(); setHefsekConfirm(false) }}>{tr("כן, לאשר")}</button>
            </div>
          </div>
        </div>
      )}

      {backupOpen && <BackupSheet onClose={() => setBackupOpen(false)} />}
      {chafifaOpen && <ChafifaSheet cycle={cycle} onRefresh={refresh} onClose={() => setChafifaOpen(false)} mikveh={mikvehInfo} />}
    </div>
  )
}
