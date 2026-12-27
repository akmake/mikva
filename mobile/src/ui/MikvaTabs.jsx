import { NavLink } from 'react-router-dom'

// שני חלקים בלשונית המקוואות: המפה, ובנפרד ממנה — למי פונים בשאלה הלכתית
export default function MikvaTabs() {
  return (
    <nav className="mk-tabs" aria-label="מקוואות או שאלת רב">
      <NavLink to="/mikvaot" end>מפה</NavLink>
      <NavLink to="/mikvaot/rabbis">שאלת רב</NavLink>
    </nav>
  )
}
