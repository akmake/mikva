import { createContext, useContext, useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { getAuthClient, getConfig } from './api'
import { Stars, Water } from './ui/Sky'
import Home from './pages/Home'
import Login from './pages/Login'
import Account from './pages/Account'
import Thanks from './pages/Thanks'
import { Accessibility, DeleteAccountPage, Privacy, Terms } from './pages/Legal'

const Ctx = createContext(null)
export const useSite = () => useContext(Ctx)

export function Nav() {
  const { user } = useSite()
  return (
    <nav className="bar">
      <Link to="/" className="brand">טהרה</Link>
      <Link to={user ? '/account' : '/login'} className="bar-link">{user ? 'המנוי שלי' : 'כניסה'}</Link>
    </nav>
  )
}

// כותרת הדפים הפנימיים: השמיים והמים של האפליקציה
export function Page({ title, lead, children }) {
  return (
    <>
      <header className="sky">
        <Stars />
        <Nav />
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        <Water />
      </header>
      <main className="body">{children}</main>
      <Footer />
    </>
  )
}

export function Footer() {
  const { config } = useSite()
  return (
    <footer className="foot">
      <Link to="/terms">תנאי שימוש</Link>
      <Link to="/privacy">פרטיות</Link>
      <Link to="/accessibility">נגישות</Link>
      <Link to="/account">ביטול מנוי</Link>
      <Link to="/delete-account">מחיקת חשבון</Link>
      {config.contactEmail && <a href={`mailto:${config.contactEmail}`}>צור קשר</a>}
    </footer>
  )
}

export default function App() {
  const [state, setState] = useState({ config: null, auth: null, user: undefined, failed: false })
  const { pathname } = useLocation()

  useEffect(() => {
    let off
    Promise.all([getConfig(), getAuthClient()])
      .then(([config, auth]) => { off = auth.onUser((user) => setState({ config, auth, user, failed: false })) })
      .catch(() => setState((s) => ({ ...s, failed: true })))
    return () => off?.()
  }, [])

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])

  if (state.failed) return <p className="wait">לא הצלחנו להתחבר לשרת. נסי לרענן את הדף.</p>
  if (state.user === undefined) return <p className="wait">רגע…</p>

  return (
    <Ctx.Provider value={state}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/account" element={<Account />} />
        <Route path="/accessibility" element={<Accessibility />} />
        <Route path="/thanks" element={<Thanks />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/delete-account" element={<DeleteAccountPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Ctx.Provider>
  )
}
