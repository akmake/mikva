import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Page, useSite } from '../App'
import { call } from '../api'

// חוזרים לכאן מדף התשלום. האישור מגיע מחברת הסליקה לשרת, ולכן בודקים כמה פעמים.
export default function Thanks() {
  const { user } = useSite()
  const [state, setState] = useState('checking') // checking | active | pending

  useEffect(() => {
    if (!user) return
    let tries = 0
    let timer
    const check = async () => {
      const status = await call('/api/subscription').catch(() => null)
      if (status?.active) return setState('active')
      if (++tries >= 6) return setState('pending')
      timer = setTimeout(check, 2000)
    }
    check()
    return () => clearTimeout(timer)
  }, [user])

  if (!user) return <Navigate to="/login" replace />

  const title = { checking: 'מאשרים את התשלום…', active: 'המנוי פעיל', pending: 'האישור עוד לא הגיע' }[state]
  return (
    <Page title={title}>
      {state === 'active' && <p className="note">אפשר להיכנס לאפליקציה עם אותו מייל וסיסמה.</p>}
      {state === 'pending' && <p className="note">זה לוקח לפעמים כמה דקות. אם חויבת והמנוי לא מופיע, פני אלינו ואל תשלמי שוב.</p>}
      <Link className="btn" to="/account">לדף המנוי</Link>
    </Page>
  )
}
