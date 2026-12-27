import { NavLink } from 'react-router-dom'
import { tr } from '../lib/i18n'

// שני חלקים בלשונית המקוואות: המפה, ובנפרד ממנה — למי פונים בשאלה הלכתית
export default function MikvaTabs() {
  return (
    <nav className="mk-tabs" aria-label={tr("מקוואות או שאלת רב")}>
      <NavLink to="/mikvaot" end>{tr("מפה")}</NavLink>
      <NavLink to="/mikvaot/rabbis">{tr("שאלת רב")}</NavLink>
    </nav>
  )
}
