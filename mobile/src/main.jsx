import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './lib/geoShim.js' // מנתב navigator.geolocation לפלאגין Capacitor על native
import './index.css'
import './styles/tahara-home.css'
import './styles/calendar.css'
import './styles/map.css'
import './styles/checklist.css'
import './styles/home.css'
import './styles/desktop.css'
import './styles/type.css'
import './styles/sky.css'
import './styles/ltr.css'
import App from './App.jsx'
import { DIR, isEn } from './lib/i18n.js'

document.documentElement.lang = isEn ? 'en' : 'he'
document.documentElement.dir = DIR
if (isEn) document.title = 'Tahara'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
