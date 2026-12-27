import { useState } from 'react'
import { Toggle, Segmented } from '../ui/controls'
import { isNative, requestNotificationPermission, pinWidget } from '../lib/nativeReminders'
import { tr } from '../lib/i18n'

const FIELD = 'h-11 rounded-sm border-2 border-solid border-transparent bg-paper-bright px-2 text-[16px] outline-none focus:border-rose'

export default function ReminderSettings({ prefs, save, Group, Row }) {
  const [note, setNote] = useState('')
  const set = (patch) => save({ reminders: patch })

  async function enable(on) {
    setNote('')
    if (on && !(await requestNotificationPermission())) {
      setNote(tr("אין הרשאה להתראות. אפשר לאשר בהגדרות הטלפון, תחת ״אפליקציות ← מקווה ← התראות״."))
      return
    }
    set({ enabled: on })
  }

  async function addWidget() {
    setNote((await pinWidget())
      ? tr("אשרי את ההוספה בחלון שנפתח.")
      : tr("במסך הבית: לחיצה ארוכה, ״ווידג׳טים״, ואז ״מקווה״."))
  }

  const kinds = [
    ['bedika', tr("בדיקות בשבעה נקיים"), tr("לפני סוף זמן בדיקת בוקר וערב")],
    ['hefsek', tr("הפסק טהרה"), tr("לפני השקיעה, כשהגיע היום")],
    ['veset', tr("ימי חשש ווסת"), tr("לקראת העונה")],
    ['mikveh', tr("ליל הטבילה"), tr("בבוקר ולפני השקיעה")],
    ['husband', tr("מתנה מהבעל"), tr("ביום המקווה, וכפתור שליחה לבעל במסך הבית")],
  ]

  return (
    <Group title={tr("תזכורות")}>
      <Row title={tr("תזכורות בטלפון")} desc={isNative ? tr("התראה גם כשהאפליקציה סגורה") : tr("ההתראות והווידג׳ט פועלים באפליקציה המותקנת בטלפון")}>
        <Toggle on={prefs.enabled} onChange={enable} />
      </Row>

      {prefs.enabled && (
        <>
          {kinds.map(([key, title, desc]) => (
            <Row key={key} title={title} desc={desc}>
              <Toggle on={prefs[key]} onChange={(v) => set({ [key]: v })} />
            </Row>
          ))}
          <Row title={tr("כמה זמן לפני")} desc={tr("דקות לפני סוף הזמן")}>
            <Segmented
              value={String(prefs.lead)}
              onChange={(v) => set({ lead: Number(v) })}
              options={[{ value: '15', label: '15' }, { value: '30', label: '30' }, { value: '60', label: '60' }]}
            />
          </Row>
          <Row title={tr("לא בשבת ובחג")} desc={tr("במקום זאת, תזכורת אחת לפני הכניסה")}>
            <Toggle on={prefs.shabbat} onChange={(v) => set({ shabbat: v })} />
          </Row>
        </>
      )}

      {prefs.husband && (
        <Row title={tr("טלפון של הבעל")} desc={tr("לשליחה ישירה בוואטסאפ (לא חובה)")}>
          <input
            type="tel" dir="ltr" inputMode="tel" placeholder="050-0000000"
            defaultValue={prefs.husbandPhone}
            onBlur={(e) => set({ husbandPhone: e.target.value.trim() })}
            className={`${FIELD} w-[140px]`}
          />
        </Row>
      )}
      <Row title={tr("הודעות דיסקרטיות")} desc={tr("בהתראה ובווידג׳ט לא ייכתב במה מדובר")}>
        <Toggle on={prefs.discreet} onChange={(v) => set({ discreet: v })} />
      </Row>
      {isNative && (
        <Row title={tr("ווידג׳ט למסך הבית")} desc={tr("לוח מצב והתזכורות הקרובות")}>
          <button onClick={addWidget} className="min-h-[44px] rounded-sm bg-[#46336a] px-4 text-[14px] font-bold text-white">{tr("הוספה")}</button>
        </Row>
      )}
      {note && <p className="py-3 text-[13px] text-ink-soft" role="status">{note}</p>}
    </Group>
  )
}
