import Icon from './Icon'
import ChabadLogo from './ChabadLogo'
import { supervisionKind } from '../lib/supervision'
import { tr } from '../lib/i18n'

// רשימת מקוואות לפי מרחק: "הקרובים אלייך", או כל מה שבאזור כתובת שחיפשו.
// km === null: מקווה שמיקומו ידוע רק לפי יישוב, ולכן אין לו מרחק.
export default function NearbyList({ items, onPick, onClose, title = tr("הקרובים אלייך"), summary, area = false }) {
  const byStreet = items.some(({ m, km }) => km != null && m.geoPrecision === 'street')
  const byTown = items.some(({ km }) => km == null)
  return (
    <section className="mk-near" data-area={area || undefined} aria-label={title}>
      <header>
        <div>
          <h3>{title}</h3>
          {summary && <small>{summary}</small>}
        </div>
        <button onClick={onClose} aria-label={tr("סגירת הרשימה")}><Icon name="x" size={19} /></button>
      </header>
      <ul>
        {items.map(({ m, km }) => (
          <li key={m.externalId}>
            <button onClick={() => onPick(m)}>
              <i data-kind={supervisionKind(m)}>{supervisionKind(m) === 'chabad' && <ChabadLogo size={18} title={tr("בפיקוח מקוואות חב״ד")} />}</i>
              <span className="body">
                <b>{m.name}</b>
                <small>{[m.address, m.city].filter(Boolean).join(', ')}</small>
              </span>
              <em>{km == null ? tr("ביישוב") : formatDistance(km)}</em>
            </button>
          </li>
        ))}
      </ul>
      <p>
        {tr("המרחק בקו אווירי")}{byStreet ? tr(", ובחלק מהמקומות משוער לפי הרחוב") : ''}.
        {' '}{byTown
          ? tr("״ביישוב״: המיקום המדויק לא ידוע, ולכן אין מרחק.")
          : !area && tr("מקוואות שמיקומם ידוע רק לפי יישוב מופיעים במפה ובחיפוש.")}
      </p>
    </section>
  )
}

function formatDistance(km) {
  return km < 1 ? tr("{0} מ׳", Math.max(50, Math.round(km * 20) * 50)) : tr("{0} ק״מ", km.toFixed(km < 10 ? 1 : 0))
}
