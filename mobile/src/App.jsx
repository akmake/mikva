import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './AppState'
import Today from './screens/Today'
import Calendar from './screens/Calendar'
import Mikvaot from './screens/Mikvaot'
import Rabbis from './screens/Rabbis'
import TabBar from './components/TabBar'
import AccountGate from './account/AccountGate'
import LockGate from './ui/LockGate'
import ConsentGate from './ui/ConsentGate'
import SyncRunner from './ui/SyncRunner'
import WatchRunner from './ui/WatchRunner'
import { useEffect } from 'react'
import { startAutoBackup } from './lib/drive'
import { DIR } from './lib/i18n'

// שלושה מסכים, אופליין מלא:
//   • "/"         — היום: תאריך, שעון, מצב טהרה, עונות ופעולות
//   • "/calendar" — לוח עברי חודשי עם סטטוס כל יום
//   • "/mikvaot"  — מפת מקוואות (אריחים מוטמעים במכשיר)
//   • "/mikvaot/rabbis" — למי פונים בשאלה הלכתית
// HashRouter — בטוח לטעינת file:// בתוך ה-WebView של Capacitor.
export default function App() {
  useEffect(() => startAutoBackup(), [])
  return (
    <ConsentGate>
    <AccountGate>
      <LockGate>
      <HashRouter>
        <AppProvider>
          <SyncRunner />
          <WatchRunner />
          <div dir={DIR} className="app-frame min-h-[100dvh]">
            <Routes>
              <Route path="/" element={<Today />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/mikvaot" element={<Mikvaot />} />
              <Route path="/mikvaot/rabbis" element={<Rabbis />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <TabBar />
        </AppProvider>
      </HashRouter>
      </LockGate>
    </AccountGate>
    </ConsentGate>
  )
}
