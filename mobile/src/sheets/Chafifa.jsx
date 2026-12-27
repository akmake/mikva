import { useState } from 'react'
import { api } from '../lib/api'
import { CHAFIFA_GROUPS, CHAFIFA_ITEMS } from '../lib/status'
import { Button, Sheet } from '../ui/controls'
import Icon from '../ui/Icon'
import { tr } from '../lib/i18n'

// ── הכנה לטבילה: רשימות סימון (מה להסיר ומה לקחת), עם סימון שנשמר בנידה ────────
export function useChafifa(cycle, onRefresh) {
  const [busy, setBusy] = useState(null)
  // סימון מוצג מיד בלחיצה, עוד לפני שהשמירה והרענון מסתיימים
  const [pending, setPending] = useState({})
  const checklist = { ...(cycle?.chafifaChecklist ?? {}), ...pending }
  const done = CHAFIFA_ITEMS.filter((i) => checklist[i.key]).length

  async function toggle(key, checked) {
    setBusy(key)
    setPending((p) => ({ ...p, [key]: checked }))
    try {
      await api.recordChafifa({ itemKey: key, checked, cycleId: cycle?._id })
      await onRefresh()
    } catch (e) { alert(e.message) }
    finally {
      setPending((p) => { const { [key]: _, ...rest } = p; return rest })
      setBusy(null)
    }
  }
  return { checklist, done, total: CHAFIFA_ITEMS.length, busy, toggle }
}

export function ChafifaList({ cycle, onRefresh }) {
  const { checklist, done, total, busy, toggle } = useChafifa(cycle, onRefresh)
  const pct = Math.round((done / total) * 100)
  return (
    <div className="ck">
      {/* ── התקדמות: המים עולים עם כל סימון ── */}
      <div className="ck-progress" data-full={done === total}>
        <p>
          {done === total
            ? <b>{tr("הכול מסומן")}</b>
            : <><b>{done}</b>{" " + tr("מתוך") + " "}{total}{" " + tr("סומנו")}</>}
        </p>
        <div className="ck-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>

      {CHAFIFA_GROUPS.map((group) => {
        const groupDone = group.items.filter((i) => checklist[i.key]).length
        const complete = groupDone === group.items.length
        return (
          <section key={group.key} className="ck-group">
            <header>
              <h3>{group.title}</h3>
              <span data-done={complete}>
                {complete && <Icon name="check" size={13} stroke={3} />}
                {groupDone}/{group.items.length}
              </span>
            </header>
            <ul>
              {group.items.map((item) => {
                const on = !!checklist[item.key]
                return (
                  <li key={item.key}>
                    <button
                      role="checkbox"
                      aria-checked={on}
                      disabled={busy === item.key}
                      onClick={() => toggle(item.key, !on)}
                      className="ck-item"
                    >
                      <span className="ck-box" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="20" height="20">
                          <path d="M5 12.6 10 17.4 19 7.4" />
                        </svg>
                      </span>
                      <span className="ck-label">{item.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

// mikveh = { done, doneAt, can, busy, onDo } — מגיע ממסך הבית ומשתמש באותה פעולה ובאותם תנאים
// (ליל הטבילה, אחרי השקיעה) של כפתור "הלכתי למקווה", בלי לחשב דבר חדש כאן.
export function ChafifaSheet({ cycle, onRefresh, onClose, mikveh }) {
  return (
    <Sheet
      title={tr("הכנה לטבילה")}
      onClose={onClose}
      footer={mikveh && <MikvehMark {...mikveh} />}
    >
      {mikveh?.done ? (
        <p className="py-6 text-center text-[15px] text-ink-mute">{tr("הטבילה נרשמה. הרשימה אופסה ותתחיל ריקה בפעם הבאה.")}</p>
      ) : (
        <>
          <ChafifaList cycle={cycle} onRefresh={onRefresh} />
          <p className="mt-4 text-[12.5px] leading-relaxed text-ink-mute">
            {tr("הסימון הוא תיעוד בלבד. הרשימה כללית, ובמקרה של ספק יש לשאול רב או מדריכת כלות.")}
          </p>
        </>
      )}
    </Sheet>
  )
}

function MikvehMark({ done, doneAt, can, busy, onDo }) {
  if (done) {
    return (
      <p className="flex items-center justify-center gap-2 rounded-md bg-tahor-wash px-4 py-3.5 text-[15px] font-semibold text-tahor">
        <Icon name="check" size={20} stroke={2.2} />
        {tr("בוצעה טבילה")}{doneAt ? ` · ${doneAt}` : ''}
      </p>
    )
  }
  if (!can) {
    return <p className="rounded bg-paper px-4 py-3.5 text-center text-[14px] text-ink-soft">{tr("סימון הטבילה יהיה זמין בליל הטבילה, משקיעה")}</p>
  }
  return (
    <Button tone="mikveh" icon="wave" disabled={busy} onClick={onDo}>{tr("סימון שבוצעה טבילה")}</Button>
  )
}
