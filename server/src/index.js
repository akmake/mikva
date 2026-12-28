import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import { fileURLToPath } from 'url'
import apiRoutes from './routes/index.js'

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) })

const app = express()
const PORT = process.env.PORT || 5000
// אין כאן כניסה בסיסמה, ולכן מאזינים רק למחשב עצמו
const HOST = process.env.HOST || '127.0.0.1'
const localOnly = ['127.0.0.1', 'localhost', '::1'].includes(HOST) && process.env.NODE_ENV !== 'production'

// הצעות נשלחות מהאפליקציה בטלפון (מקור https://localhost), ולכן פתוח רק לנתיב הזה
app.use('/api/suggestions', cors())
app.use(cors({ origin: /^http:\/\/localhost:\d+$/ }))
app.use(express.json())

// שרת שפתוח לרשת מגיש רק את מה שציבורי. ראיות, מחזורים וחישובים נשארים חסומים.
app.use('/api', (req, res, next) => {
  if (localOnly || /^\/(health|suggestions|mikvas)(\/|$)/.test(req.path)) return next()
  res.status(403).json({ error: 'זמין רק מהמחשב שעליו השרת רץ' })
})
app.use('/api', apiRoutes)

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB מחובר')
    app.listen(PORT, HOST, () => console.log(`שרת רץ על ${HOST}:${PORT}`))
  })
  .catch((err) => {
    console.error('שגיאה בחיבור ל-MongoDB:', err.message)
    process.exit(1)
  })
