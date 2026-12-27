import { NavLink } from 'react-router-dom'
import Icon from '../ui/Icon'
import { useApp } from '../AppState'
import { tr } from '../lib/i18n'

const TABS = [
  { to: '/',          label: tr("היום"),     icon: 'home' },
  { to: '/calendar',  label: tr("לוח שנה"),  icon: 'calendar' },
  { to: '/mikvaot',   label: tr("מקוואות"),  icon: 'pin' },
]

// סרגל ניווט תחתון (במחשב: סרגל צד). הסגנון ב-styles/tahara-home.css, home.css ו-desktop.css.
// "עוד" פותח את ההגדרות הקיימות.
export default function TabBar() {
  const { openSettings } = useApp()
  return (
    <nav className="tahara-nav is-home" aria-label={tr("ניווט ראשי")}>
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === '/'}>
          <Icon name={t.icon} size={23} stroke={1.6} />
          <span>{t.label}</span>
        </NavLink>
      ))}
      <button onClick={openSettings}>
        <Icon name="gear" size={23} stroke={1.6} />
        <span>{tr("עוד")}</span>
      </button>
    </nav>
  )
}
