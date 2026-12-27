import { useState } from 'react'
import { api } from '../lib/api'
import { Sheet, Toggle, Segmented } from '../ui/controls'
import ReminderSettings from './ReminderSettings'
import ContactSheet from './ContactSheet'
import AccountGroup from '../account/AccountGroup'
import Icon from '../ui/Icon'
import { candleMinutes } from '../lib/holy'
import { reminderPrefs } from '../lib/reminderPlan'

function Row({ title, desc, children }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#e2dbe8] py-4 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[16px] font-medium leading-tight">{title}</p>
        {desc && <p className="mt-1 text-[13px] leading-snug text-ink-soft">{desc}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Link({ icon, label, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[54px] w-full items-center gap-3 border-b border-[#e2dbe8] text-[16px] font-medium last:border-b-0">
      <Icon name={icon} size={20} stroke={1.8} />
      <span className="flex-1 text-start">{label}</span>
      <Icon name="chevL" size={18} />
    </button>
  )
}

function Group({ title, children }) {
  return (
    <section className="mb-6">
      <h3 className="sec-h mb-2">{title}</h3>
      <div className="rounded bg-paper px-3.5">{children}</div>
    </section>
  )
}

export default function SettingsSheet({ cycle, abroad, location, onClose, onRefresh, onStats }) {
  const [loading, setLoading] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const region = cycle?.region ?? 'auto'
  const autoMinutes = location ? candleMinutes('auto', location) : 18

  async function save(patch) {
    setLoading(true)
    try { await api.updateSettings(patch); await onRefresh() }
    catch (e) { alert(e.message) }
    finally { setLoading(false) }
  }

  return (
    <Sheet title="הגדרות" onClose={onClose}>
      <div className={loading ? 'pointer-events-none opacity-60' : ''}>
        <Group title="איפה את נמצאת">
          <div className="border-b border-[#e2dbe8] py-4">
            <p className="mb-2 text-[16px] font-medium leading-tight">ארץ ישראל או חוץ לארץ</p>
            <Segmented
              value={region}
              onChange={(v) => save({ region: v })}
              options={[{ value: 'auto', label: 'לפי המיקום' }, { value: 'israel', label: 'ארץ ישראל' }, { value: 'abroad', label: 'חוץ לארץ' }]}
            />
            <p className="mt-2 text-[13px] leading-snug text-ink-soft">
              {abroad
                ? 'מחושב לפי חוץ לארץ: יום טוב שני של גלויות, הדלקת נרות ועירוב תבשילין.'
                : 'מחושב לפי ארץ ישראל: יום טוב אחד.'}
              {region === 'auto' && !location && ' עדיין לא התקבל מיקום.'}
            </p>
          </div>
          <Row title="הדלקת נרות" desc="כמה דקות לפני השקיעה">
            <select
              value={cycle?.candleMinutes ?? 'auto'}
              onChange={(e) => save({ candleMinutes: e.target.value })}
              aria-label="דקות להדלקת נרות"
              className="h-11 rounded-sm bg-paper-bright px-2 text-[15px] font-medium"
            >
              <option value="auto">אוטומטי ({autoMinutes})</option>
              {[18, 20, 22, 30, 40].map((m) => <option key={m} value={String(m)}>{m} דקות</option>)}
            </select>
          </Row>
        </Group>

        <ReminderSettings prefs={reminderPrefs(cycle?.reminders)} save={save} Group={Group} Row={Row} />

        <Group title="חישוב ווסתות">
          <Row title="שיטת שוע״ר להפלגה" desc="חישוב הפלגה מסוף הדימום (הפסק) ולא מתחילתו">
            <Toggle on={!!cycle?.useShuar} onChange={(v) => save({ useShuar: v })} />
          </Row>
          <Row title="חומרת יום ל״א" desc="פרישה גם ביום ל״א בעונת הראייה (כד,כט)">
            <Toggle on={!!cycle?.onaBeinonit31} onChange={(v) => save({ onaBeinonit31: v })} />
          </Row>
          <Row title="ל׳ בחודש חסר" desc="כשראיית ל׳ והחודש הבא חסר">
            <Segmented
              value={cycle?.day30Policy ?? 'tzemach_tzedek'}
              onChange={(v) => save({ day30Policy: v })}
              options={[{ value: 'tzemach_tzedek', label: 'צמח צדק' }, { value: 'rosh_chodesh', label: 'ר״ח' }]}
            />
          </Row>
        </Group>

        <Group title="מצב אישי">
          <Row title="הריון" desc="מצב מסולקת דמים — ממתן חששות ווסת">
            <Toggle
              on={!!cycle?.isPregnant}
              onChange={(v) => save(v
                ? { isPregnant: true, pregnancyStart: cycle?.latestSighting?.gregorianDatetime ?? null }
                : { isPregnant: false })}
            />
          </Row>
          <Row title="מניקה" desc="מצב מסולקת דמים — ממתן חששות ווסת">
            <Toggle on={!!cycle?.isMeineket} onChange={(v) => save({ isMeineket: v })} />
          </Row>
          <Row title="שאלת הריון" desc="ימים מהראייה האחרונה שאחריהם נשאל אם את בהריון (0 = כבוי)">
            <input
              type="number" min="0" max="365" inputMode="numeric"
              defaultValue={cycle?.pregnancyPromptDays ?? 60}
              onBlur={(e) => save({ pregnancyPromptDays: Math.max(0, Number(e.target.value) || 0) })}
              className="h-11 w-[68px] rounded-sm border-2 border-transparent bg-paper-bright text-center text-[17px] font-bold outline-none focus:border-rose"
            />
          </Row>
        </Group>

        <Group title="עוד">
          <Link icon="chart" label="סטטיסטיקה של המחזורים" onClick={onStats} />
          <Link icon="mail" label="צור קשר עם המערכת" onClick={() => setContactOpen(true)} />
        </Group>

        <AccountGroup Group={Group} />
        <p className="text-[12px] leading-relaxed text-ink-mute">
          בכל ספק — יש לשאול רב.
        </p>

        {contactOpen && <ContactSheet onClose={() => setContactOpen(false)} />}
      </div>
    </Sheet>
  )
}
