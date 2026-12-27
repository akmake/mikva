import { useMemo, useState } from 'react'
import { JewishCalendar } from 'kosher-zmanim'
import { api } from '../lib/api'
import {
  hebrewDateEquals, daysBetween, todayHebrew, ONAH_HE, DOW_HE,
} from '../lib/hebrewCalendar'
import { plannedMikvehDay, hefsekTaharaDay, hefsekWindow, bedikaWindows } from '../lib/cycleCalculator'
import { SOURCE_LABEL, SOURCE_TYPE } from '../lib/veset/sourceTypes'
import { dayLabel, monthLabel, toHebrewYear, holidayLabel, fmtTime, fmtRange } from '../lib/hebrewText'
import { hebrewDayZmanim } from '../lib/zmanimDay'
import { mikvehNight } from '../lib/reminderPlan'
import Icon from '../ui/Icon'
import OnahStrip from '../ui/OnahStrip'
import { Button, EventRow, Sheet, SectionHead } from '../ui/controls'
import { ChafifaList } from './Chafifa'
import { tr, LOCALE } from '../lib/i18n'

const C = {
  blood: '#a8213f', hefsek: '#e0a100', count: '#197f91', mikveh: '#136777', concern: '#e8791c', mute: '#8d7f97',
}

export default function DaySheet({ hd, status, cycle, cleanState, sightings, vesetConcerns = [], location, abroad, phase, onClose, onRefresh }) {
  const [view, setView] = useState('main') // main | sighting | bedika
  const [timeInput, setTimeInput] = useState('')
  const [sourceType, setSourceType] = useState(SOURCE_TYPE.VESET)
  const [birthDate, setBirthDate] = useState('') // דם לידה — תאריך הלידה (yyyy-mm-dd)
  const [loading, setLoading] = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)

  const tz  = location?.tz ?? 'Asia/Jerusalem'
  const lat = location?.lat ?? 31.7683
  const lng = location?.lng ?? 35.2137

  const jc = useMemo(() => {
    const c = new JewishCalendar()
    c.setJewishDate(hd.year, hd.month, hd.day)
    return c
  }, [hd])
  const zmanim = useMemo(() => hebrewDayZmanim(hd, lat, lng, tz), [hd, lat, lng, tz])
  const holiday = useMemo(() => holidayLabel(jc, abroad), [jc, abroad])

  // עונה מחושבת מהשעה שהוזנה ומזמני היום בפועל
  const computedOnah = useMemo(() => {
    if (!timeInput || !zmanim.dayStart || !zmanim.dayEnd) return null
    const [h, m] = timeInput.split(':').map(Number)
    const entered = h * 60 + m
    const rise = zmanim.dayStart.getHours() * 60 + zmanim.dayStart.getMinutes()
    const set  = zmanim.dayEnd.getHours() * 60 + zmanim.dayEnd.getMinutes()
    return entered >= rise && entered < set ? 'day' : 'night'
  }, [timeInput, zmanim])

  // השוואה כרונולוגית אמיתית (לא compareHebrewDates שאינו נכון מעבר לגבול תשרי)
  const daysFromToday = daysBetween(todayHebrew(), hd)
  const isFuture = daysFromToday > 0
  const isPast   = daysFromToday < 0
  const daySightings = sightings.filter((s) => hebrewDateEquals(s.hebrewDate, hd))
  const dayType = status?.type ?? 'normal'
  const thisDayConcerns = vesetConcerns.filter((c) => hebrewDateEquals(c.hebrewDate, hd))

  const isBlocked = phase === 'blocked'
  const canRecordSighting = !daySightings.length && !isFuture
  // הפסק טהרה מותר רק מיום ה-5 של הנידה (onset+4); blocked → הפסק חדש מיד
  const onsetHD = cycle?.latestSighting?.hebrewDate ?? cycle?.bleedings?.[0]?.hebrewDate ?? null
  const hefsekDayReached = onsetHD ? daysBetween(hefsekTaharaDay(onsetHD), hd) >= 0 : false
  const canDoHefsek = !isFuture && (
    (phase === 'waiting_hefsek' && !cycle?.hefsekTahara && hefsekDayReached) || isBlocked
  )
  // גם ביום השביעי, שמסומן כיום הטבילה, נרשמות בדיקות
  const canRecordBedika = phase === 'counting_7'
    && (dayType === 'clean' || (dayType === 'mikveh_planned' && status?.dayNum <= 7)) && !isFuture
  // טבילה: מליל הטבילה המוקדם ואילך (הפסק+8), לא תלוי בסימון הבדיקות באפליקציה
  const mikvehEarliestHD = cycle?.hefsekTahara?.hebrewDate
    ? plannedMikvehDay(cycle.hefsekTahara.hebrewDate, cleanState?.complete ? cleanState.tovelDay : 7)
    : null
  // מהשקיעה של היום השביעי: גם מהיום עצמו וגם מהתאריך של ליל הטבילה
  const canRecordMikveh = !!mikvehEarliestHD && !cycle?.mikveDate?.actual
    && daysBetween(mikvehEarliestHD, hd) >= -1
    && (!isFuture || hebrewDateEquals(mikvehEarliestHD, hd))
    && mikvehNight(mikvehEarliestHD, new Date(), { lat, lng }).started
  const canMarkClean = isPast && thisDayConcerns.length > 0 && daySightings.length === 0

  const hefsekWin = canDoHefsek ? hefsekWindow(hd, lat, lng) : null
  const bedikaWin = canRecordBedika ? bedikaWindows(hd, lat, lng) : null

  async function run(fn, after) {
    setLoading(true)
    try { await fn(); await onRefresh(); after?.() }
    catch (e) { alert(e.message) }
    finally { setLoading(false) }
  }

  const isLeida = sourceType === SOURCE_TYPE.LEIDA
  const doRecordSighting = () => {
    if (!computedOnah || (isLeida && !birthDate)) return
    return run(async () => {
      const gd = jc.getDate()
      const [h, m] = timeInput.split(':').map(Number)
      let datetime
      if (computedOnah === 'day') datetime = new Date(gd.year, gd.month - 1, gd.day, h, m, 0)
      else datetime = h < 12
        ? new Date(gd.year, gd.month - 1, gd.day, h, m, 0)
        : new Date(gd.year, gd.month - 1, gd.day - 1, h, m, 0)
      await api.recordSighting({
        gregorianDatetime: datetime.toISOString(), hebrewDate: hd, onah: computedOnah, sourceType, lat, lng,
        ...(isLeida ? { birthDate } : {}),
      })
    }, () => { setView('main'); setTimeInput(''); setSourceType(SOURCE_TYPE.VESET); setBirthDate('') })
  }
  const doHefsek = () => run(
    () => api.recordHefsek({ gregorianDatetime: new Date().toISOString(), hebrewDate: hd, cycleId: cycle?._id }),
    () => setView('main'),
  )
  const doBedika = (type, result) => run(
    () => api.recordBedika({ dayNumber: status?.dayNum, hebrewDate: hd, type, result, cycleId: cycle?._id }),
  )
  const doMikveh = () => run(
    () => api.recordMikveh({ gregorianDatetime: new Date().toISOString(), cycleId: cycle?._id }),
    onClose,
  )
  const doMarkClean = (c) => run(() => api.recordCleanPass({
    concernType: c.type, concernId: c.id, hebrewDate: c.hebrewDate, onah: c.onah, relatedSightingId: c.relatedSightingId,
  }))
  const doUndoClean = (c) => c.observationIds?.length
    ? run(() => api.deleteObservation(c.observationIds[0])) : null
  const doDeleteSighting = (id) => run(() => api.deleteSighting(id), () => setConfirmDel(null))

  const eyebrow = [tr("יום {0}", DOW_HE[jc.getDayOfWeek()]), toHebrewYear(hd.year), holiday].filter(Boolean).join(' · ')

  return (
    <Sheet eyebrow={eyebrow} title={`${dayLabel(hd.day)} ${monthLabel(hd.year, hd.month)}`} onClose={onClose}>
      <OnahStrip
        night={{ start: zmanim.nightStart, end: zmanim.dayStart }}
        day={{ start: zmanim.dayStart, end: zmanim.dayEnd }}
        tz={tz} period={null} pct={null} height={84} compact
      />

      {/* ── אירועי היום ── */}
      <div className="mt-5">
        {daySightings.map((s) => (
          <EventRow
            key={s._id}
            color={C.blood}
            title={tr("ראייה")}
            sub={[ONAH_HE[s.onah], SOURCE_LABEL[s.sourceType], s.sourceType === 'leida' && s.birthDate ? tr("לידה: {0}", new Date(s.birthDate).toLocaleDateString(LOCALE)) : null].filter(Boolean).join(' · ')}
            right={
              confirmDel === s._id ? (
                <div className="flex items-center gap-1 self-center">
                  <button onClick={() => doDeleteSighting(s._id)} disabled={loading}
                    className="rounded bg-blood px-3 py-1.5 text-[13px] font-semibold text-paper-bright">{tr("מחיקה")}</button>
                  <button onClick={() => setConfirmDel(null)}
                    className="px-2 py-1.5 text-[13px] text-ink-soft">{tr("ביטול")}</button>
                </div>
              ) : (
                <button onClick={() => setConfirmDel(s._id)} aria-label={tr("מחיקת ראייה")}
                  className="flex h-10 w-10 items-center justify-center self-center text-ink-mute">
                  <Icon name="trash" size={19} />
                </button>
              )
            }
          />
        ))}
        {dayType === 'hefsek' && <EventRow color={C.hefsek} title={tr("הפסק טהרה")} />}
        {(dayType === 'clean' || dayType === 'clean_7') && (
          <EventRow color={C.count}
            title={tr("יום {0} מתוך 7 נקיים", status?.dayNum)}
            sub={dayType === 'clean_7' ? tr("הושלמה הספירה") : null} />
        )}
        {dayType === 'clean_blocked' && (
          <EventRow color={C.blood} title={tr("נמצא דם ביום {0}", status?.dayNum)}
            sub={tr("הספירה נפסלה — יש להתחיל הפסק טהרה חדש")} />
        )}
        {isBlocked && dayType !== 'clean_blocked' && (
          <EventRow color={C.blood} title={tr("הספירה נפסקה")} sub={tr("נדרש הפסק טהרה חדש")} />
        )}
        {(dayType === 'mikveh' || dayType === 'mikveh_planned') && (
          <EventRow color={C.mikveh} title={dayType === 'mikveh' ? tr("טבילה במקווה") : tr("טבילה בערב")}
            sub={dayType === 'mikveh' ? null : tr("יום נקי {0}", status?.dayNum)} />
        )}
        {status?.mikvehOverdue && (
          <EventRow color={C.blood} title={tr("עברה ליל הטבילה")} sub={tr("טרם נרשמה טבילה")} />
        )}

        {thisDayConcerns.map((c) => {
          const uprooted = c.uprooted || c.passed
          const progress = c.needed > 1
            ? tr("עקירה {0} מתוך {1}", c.cleanPasses, c.needed)
            : c.cleanPasses >= 1 ? tr("עבר ללא ראייה") : null
          return (
            <EventRow
              key={c.id}
              color={uprooted ? C.mute : C.concern}
              muted={uprooted}
              title={tr("חשש {0} · {1}", c.label, ONAH_HE[c.onah])}
              sub={[c.isKavua ? tr("קבוע") : null, progress].filter(Boolean).join(' · ') || null}
              right={isPast && daySightings.length === 0 && !uprooted ? (
                <button
                  onClick={() => doMarkClean(c)}
                  disabled={loading || c.cleanPasses >= 1}
                  className="self-center rounded-md border border-rose/40 text-rose px-3 py-1.5 text-[13px] font-semibold disabled:opacity-40"
                >
                  {tr("עבר ללא ראייה")}
                </button>
              ) : (isPast && c.cleanPasses >= 1 ? (
                <button onClick={() => doUndoClean(c)} disabled={loading}
                  className="flex items-center gap-1 self-center px-2 py-1.5 text-[13px] text-ink-soft">
                  <Icon name="undo" size={15} />{" " + tr("בטל")}
                </button>
              ) : null)}
            />
          )
        })}
      </div>

      {/* ── חלונות זמן ── */}
      {canDoHefsek && hefsekWin && (
        <div className="mt-4 flex items-baseline justify-between rounded bg-hefsek-wash px-4 py-3.5">
          <span className="eyebrow">{tr("חלון הפסק טהרה")}</span>
          <span className="tabular text-[17px] font-medium">{fmtRange(hefsekWin.earliest, hefsekWin.latest, tz)}</span>
        </div>
      )}
      {canRecordBedika && bedikaWin && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded bg-count-wash px-4 py-3">
            <p className="eyebrow mb-1">{tr("בדיקת בוקר")}</p>
            <p className="tabular text-[17px] font-bold">{fmtRange(bedikaWin.morningStart, bedikaWin.morningEnd, tz)}</p>
          </div>
          <div className="rounded bg-count-wash px-4 py-3">
            <p className="eyebrow mb-1">{tr("בדיקת ערב")}</p>
            <p className="tabular text-[17px] font-bold">{fmtRange(bedikaWin.eveningStart, bedikaWin.eveningEnd, tz)}</p>
          </div>
        </div>
      )}

      {/* ── טופס רישום ראייה ── */}
      {view === 'sighting' && (
        <div className="mt-5 border-t border-rule pt-4">
          <h3 className="font-serif text-[30px] leading-tight">{tr("רישום ראייה")}</h3>
          <p className="mt-1 text-[13px] text-ink-soft">{tr("בחרי את סוג הראייה והזיני את השעה. העונה תחושב עבורך.")}</p>

          <p className="eyebrow mb-2 mt-5">{tr("סוג הראייה")}</p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(SOURCE_LABEL).map(([val, label]) => {
              const active = sourceType === val
              const feeds = val === SOURCE_TYPE.VESET || val === SOURCE_TYPE.BEDIKA
              return (
                <button key={val} onClick={() => setSourceType(val)}
                  aria-pressed={active}
                  className={`flex min-h-[60px] flex-col justify-center rounded border-2 border-solid px-3 py-2 text-start transition-colors ${
                    active ? 'border-blood bg-blood-wash text-blood' : 'border-transparent bg-paper text-ink'
                  }`}>
                  <span className="text-[15px] font-bold leading-tight">{label}</span>
                  <span className="mt-1 text-[12px] font-normal leading-none text-ink-soft">{feeds ? tr("נכנס לחישוב") : tr("מטמא בלבד")}</span>
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-[12px] text-ink-mute">{tr("רק ראייה ובדיקה נכנסות לחישוב הווסתות · שאר הסוגים מטמאים בלבד")}</p>

          {isLeida && (
            <div className="mt-5 rounded bg-rose-wash p-3.5">
              <label htmlFor="birth-date" className="eyebrow mb-2 block">{tr("מתי הייתה הלידה?") + " "}<span className="text-blood">*</span></label>
              <input
                id="birth-date" type="date" value={birthDate} max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded border-2 border-transparent bg-paper-bright px-4 py-3 text-center text-[18px] font-medium outline-none focus:border-blood"
              />
              <p className="mt-2 text-[12px] text-ink-mute">{tr("תאריך הלידה נשמר יחד עם הראייה.")}</p>
            </div>
          )}

          <label htmlFor="sighting-time" className="eyebrow mb-2 mt-5 block">{tr("שעת הראייה")}</label>
          <input
            id="sighting-time" type="time" value={timeInput} dir="ltr"
            onChange={(e) => setTimeInput(e.target.value)}
            className="tabular w-full rounded border-2 border-transparent bg-paper px-4 py-2.5 text-center text-[38px] font-light outline-none focus:border-blood"
          />

          <div className={`mt-2 flex min-h-[52px] items-center justify-center gap-2 rounded text-[14px] ${computedOnah === 'night' ? 'bg-rose text-white' : computedOnah === 'day' ? 'bg-hefsek-wash' : 'bg-paper'}`}>
            {computedOnah ? (
              <>
                <Icon name={computedOnah === 'day' ? 'sun' : 'moon'} size={20} />
                <span className="font-semibold">{computedOnah === 'day' ? tr("עונת היום") : tr("עונת הלילה")}</span>
                <span className="tabular opacity-75">
                  {computedOnah === 'day'
                    ? fmtRange(zmanim.dayStart, zmanim.dayEnd, tz)
                    : fmtRange(zmanim.nightStart, zmanim.dayStart, tz)}
                </span>
              </>
            ) : <span className="text-ink-mute">{tr("העונה תופיע אחרי הזנת שעה")}</span>}
          </div>

          <div className="mt-4 grid grid-cols-[1fr_2fr] gap-2">
            <Button tone="quiet" size="md" onClick={() => { setView('main'); setTimeInput(''); setSourceType(SOURCE_TYPE.VESET); setBirthDate('') }}>{tr("ביטול")}</Button>
            <Button tone="blood" size="md" onClick={doRecordSighting} disabled={loading || !timeInput || !computedOnah || (isLeida && !birthDate)}>
              {loading ? tr("שומר…") : tr("שמירת הראייה")}
            </Button>
          </div>
        </div>
      )}

      {/* ── רישום בדיקה ── */}
      {view === 'bedika' && (
        <div className="mt-5 border-t border-rule pt-4">
          <h3 className="font-serif text-[30px] leading-tight">{tr("בדיקות יום") + " "}{status?.dayNum}</h3>
          <div className="mt-3 space-y-2">
            <Button tone="count" size="md" icon="check" disabled={loading} onClick={() => doBedika('morning', 'clean')}>{tr("בדיקת בוקר — נקייה")}</Button>
            <Button tone="count" size="md" icon="check" disabled={loading} onClick={() => doBedika('evening', 'clean')}>{tr("בדיקת ערב — נקייה")}</Button>
            <Button tone="blood" size="md" icon="drop" disabled={loading} onClick={() => doBedika('morning', 'stain')}>{tr("נמצא דם")}</Button>
            <Button tone="quiet" size="md" onClick={() => setView('main')}>{tr("סגירה")}</Button>
          </div>
        </div>
      )}

      {/* ── פעולות ── */}
      {view === 'main' && (
        <div className="mt-6 space-y-2.5">
          {canRecordSighting && <Button tone="blood" icon="drop" onClick={() => setView('sighting')}>{tr("רישום ראייה")}</Button>}
          {canDoHefsek && (
            <Button tone="hefsek" icon="check" disabled={loading} onClick={doHefsek}>
              {isBlocked ? tr("הפסק טהרה חדש — התחלת ספירה מחדש") : tr("אישור הפסק טהרה")}
            </Button>
          )}
          {canRecordBedika && <Button tone="count" icon="plus" onClick={() => setView('bedika')}>{tr("רישום בדיקה")}</Button>}
          {canRecordMikveh && (
            <div className="pt-3">
              <SectionHead>{tr("הכנה לטבילה")}</SectionHead>
              <div className="mb-4">
                <ChafifaList cycle={cycle} onRefresh={onRefresh} />
              </div>
              <Button tone="mikveh" icon="wave" disabled={loading} onClick={doMikveh}>{tr("אישור טבילה במקווה")}</Button>
              <p className="mt-2 text-center text-[12px] text-ink-mute">
                {tr("טבילה בליל הטבילה — יש לוודא אישור/בירור עם רב במקרה של ספק")}
              </p>
            </div>
          )}
          {!canRecordSighting && !canDoHefsek && !canRecordBedika && !canRecordMikveh && !canMarkClean && (
            <p className="py-4 text-center text-[14px] text-ink-mute">{isFuture ? tr("תאריך עתידי") : tr("אין פעולות זמינות")}</p>
          )}
        </div>
      )}
    </Sheet>
  )
}
