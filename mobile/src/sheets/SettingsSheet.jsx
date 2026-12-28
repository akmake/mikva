import { useState } from 'react'
import { api } from '../lib/api'
import { Sheet, Toggle, Segmented } from '../ui/controls'
import ReminderSettings from './ReminderSettings'
import ContactSheet from './ContactSheet'
import LockSheet from './LockSheet'
import BackupSheet from './BackupSheet'
import SyncSheet from './SyncSheet'
import PrivacySheet from './PrivacySheet'
import FixSheet from './FixSheet'
import TermsSheet from './TermsSheet'
import AccessibilitySheet from './AccessibilitySheet'
import LicensesSheet from './LicensesSheet'
import { useAccount } from '../account/AccountGate'
import { syncAvailable } from '../lib/sync'
import LangSwitch from '../ui/LangSwitch'
import AccountGroup from '../account/AccountGroup'
import Icon from '../ui/Icon'
import { candleMinutes } from '../lib/holy'
import { reminderPrefs } from '../lib/reminderPlan'
import { tr } from '../lib/i18n'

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
  const [lockOpen, setLockOpen] = useState(false)
  const [backupOpen, setBackupOpen] = useState(false)
  const [syncOpen, setSyncOpen] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [fixOpen, setFixOpen] = useState(false)
  const [doc, setDoc] = useState(null) // terms | access | licenses
  const canSync = useAccount().enabled && syncAvailable
  const region = cycle?.region ?? 'auto'
  const autoMinutes = location ? candleMinutes('auto', location) : 18

  async function save(patch) {
    setLoading(true)
    try { await api.updateSettings(patch); await onRefresh() }
    catch (e) { alert(e.message) }
    finally { setLoading(false) }
  }

  return (
    <Sheet title={tr("הגדרות")} onClose={onClose}>
      <div className={loading ? 'pointer-events-none opacity-60' : ''}>
        <div className="mb-6 flex items-center justify-between rounded bg-paper px-3.5 py-3">
          <p className="text-[16px] font-medium">שפה · Language</p>
          <LangSwitch className="min-h-[44px] rounded-sm bg-paper-bright px-4 text-[15px] font-bold text-rose" />
        </div>
        <Group title={tr("איפה את נמצאת")}>
          <div className="border-b border-[#e2dbe8] py-4">
            <p className="mb-2 text-[16px] font-medium leading-tight">{tr("ארץ ישראל או חוץ לארץ")}</p>
            <Segmented
              value={region}
              onChange={(v) => save({ region: v })}
              options={[{ value: 'auto', label: tr("לפי המיקום") }, { value: 'israel', label: tr("ארץ ישראל") }, { value: 'abroad', label: tr("חוץ לארץ") }]}
            />
            <p className="mt-2 text-[13px] leading-snug text-ink-soft">
              {abroad
                ? tr("מחושב לפי חוץ לארץ: יום טוב שני של גלויות, הדלקת נרות ועירוב תבשילין.")
                : tr("מחושב לפי ארץ ישראל: יום טוב אחד.")}
              {region === 'auto' && !location && tr(" עדיין לא התקבל מיקום.")}
            </p>
          </div>
          <Row title={tr("הדלקת נרות")} desc={tr("כמה דקות לפני השקיעה")}>
            <select
              value={cycle?.candleMinutes ?? 'auto'}
              onChange={(e) => save({ candleMinutes: e.target.value })}
              aria-label={tr("דקות להדלקת נרות")}
              className="h-11 rounded-sm bg-paper-bright px-2 text-[15px] font-medium"
            >
              <option value="auto">{tr("אוטומטי (")}{autoMinutes})</option>
              {[18, 20, 22, 30, 40].map((m) => <option key={m} value={String(m)}>{m}{" " + tr("דקות")}</option>)}
            </select>
          </Row>
        </Group>

        <ReminderSettings prefs={reminderPrefs(cycle?.reminders)} save={save} Group={Group} Row={Row} />

        <Group title={tr("חישוב ווסתות")}>
          <Row title={tr("שיטת שוע״ר להפלגה")} desc={tr("חישוב הפלגה מסוף הדימום (הפסק) ולא מתחילתו")}>
            <Toggle on={!!cycle?.useShuar} onChange={(v) => save({ useShuar: v })} />
          </Row>
          <Row title={tr("חומרת יום ל״א")} desc={tr("פרישה גם ביום ל״א בעונת הראייה (כד,כט)")}>
            <Toggle on={!!cycle?.onaBeinonit31} onChange={(v) => save({ onaBeinonit31: v })} />
          </Row>
          <Row title={tr("ל׳ בחודש חסר")} desc={tr("כשראיית ל׳ והחודש הבא חסר")}>
            <Segmented
              value={cycle?.day30Policy ?? 'tzemach_tzedek'}
              onChange={(v) => save({ day30Policy: v })}
              options={[{ value: 'tzemach_tzedek', label: tr("צמח צדק") }, { value: 'rosh_chodesh', label: tr("ר״ח") }]}
            />
          </Row>
        </Group>

        <Group title={tr("מצב אישי")}>
          <Row title={tr("הריון")} desc={tr("מצב מסולקת דמים — ממתן חששות ווסת")}>
            <Toggle
              on={!!cycle?.isPregnant}
              onChange={(v) => save(v
                ? { isPregnant: true, pregnancyStart: cycle?.latestSighting?.gregorianDatetime ?? null }
                : { isPregnant: false })}
            />
          </Row>
          <Row title={tr("מניקה")} desc={tr("מצב מסולקת דמים — ממתן חששות ווסת")}>
            <Toggle on={!!cycle?.isMeineket} onChange={(v) => save({ isMeineket: v })} />
          </Row>
          <Row title={tr("שאלת הריון")} desc={tr("ימים מהראייה האחרונה שאחריהם נשאל אם את בהריון (0 = כבוי)")}>
            <input
              type="number" min="0" max="365" inputMode="numeric"
              defaultValue={cycle?.pregnancyPromptDays ?? 60}
              onBlur={(e) => save({ pregnancyPromptDays: Math.max(0, Number(e.target.value) || 0) })}
              className="h-11 w-[68px] rounded-sm border-2 border-transparent bg-paper-bright text-center text-[17px] font-bold outline-none focus:border-rose"
            />
          </Row>
        </Group>

        <Group title={tr("פרטיות וגיבוי")}>
          <Link icon="list" label={tr("קוד נעילה")} onClick={() => setLockOpen(true)} />
          <Link icon="check" label={tr("גיבוי ושחזור")} onClick={() => setBackupOpen(true)} />
          {canSync && <Link icon="list" label={tr("סנכרון בין המכשירים")} onClick={() => setSyncOpen(true)} />}
          <Link icon="list" label={tr("מדיניות פרטיות")} onClick={() => setPrivacyOpen(true)} />
        </Group>

        <Group title={tr("תיקון ומחיקה")}>
          <Link icon="trash" label={tr("מחיקת רישום שגוי ואיפוס")} onClick={() => setFixOpen(true)} />
        </Group>

        <Group title={tr("עוד")}>
          <Link icon="chart" label={tr("סטטיסטיקה של המחזורים")} onClick={onStats} />
          <Link icon="mail" label={tr("צור קשר עם המערכת")} onClick={() => setContactOpen(true)} />
          <Link icon="list" label={tr("תנאי שימוש")} onClick={() => setDoc('terms')} />
          <Link icon="list" label={tr("נגישות")} onClick={() => setDoc('access')} />
          <Link icon="list" label={tr("רישיונות")} onClick={() => setDoc('licenses')} />
        </Group>

        <AccountGroup Group={Group} />
        <p className="text-[12px] leading-relaxed text-ink-mute">
          {tr("בכל ספק — יש לשאול רב.")}
        </p>

        {contactOpen && <ContactSheet onClose={() => setContactOpen(false)} />}
        {lockOpen && <LockSheet onClose={() => setLockOpen(false)} />}
        {backupOpen && <BackupSheet onClose={() => setBackupOpen(false)} />}
        {syncOpen && <SyncSheet onClose={() => setSyncOpen(false)} />}
        {privacyOpen && <PrivacySheet onClose={() => setPrivacyOpen(false)} />}
        {fixOpen && <FixSheet onClose={() => setFixOpen(false)} />}
        {doc === 'terms' && <TermsSheet onClose={() => setDoc(null)} />}
        {doc === 'access' && <AccessibilitySheet onClose={() => setDoc(null)} />}
        {doc === 'licenses' && <LicensesSheet onClose={() => setDoc(null)} />}
      </div>
    </Sheet>
  )
}
