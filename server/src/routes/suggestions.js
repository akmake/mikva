import { Router } from 'express'
import Suggestion from '../models/Suggestion.js'

// קבלת הצעות מהאפליקציה, עם הגבלת קצב. קריאת ההצעות דורשת ADMIN_TOKEN, ובלעדיו היא כבויה.
const router = Router()

const LIMIT = 5
const WINDOW = 10 * 60 * 1000
const hits = new Map()

function tooMany(ip) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW)
  if (recent.length >= LIMIT) return true
  hits.set(ip, [...recent, now])
  if (hits.size > 5000) hits.clear()
  return false
}

const FIELDS = ['kind', 'city', 'name', 'address', 'phone', 'details']

router.post('/', async (req, res) => {
  const data = Object.fromEntries(FIELDS.map((f) => [f, typeof req.body?.[f] === 'string' ? req.body[f].trim() : '']))
  // הצעה למאגר דורשת עיר ופרטים; פנייה למערכת דורשת הודעה בלבד
  const contact = ['פנייה', 'בקשה', 'תקלה'].includes(data.kind)
  const ok = contact ? data.details : data.city && (data.name || data.address || data.details)
  // רב למאגר: חובה טלפון וכתובת עם מספר בית
  if (data.kind === 'רב' && !(data.name && data.phone.replace(/\D/g, '').length >= 9 && /\S.*\s\d/.test(data.address))) {
    return res.status(400).json({ error: 'חובה לציין שם, טלפון וכתובת מדויקת' })
  }
  if (!ok) return res.status(400).json({ error: contact ? 'חסרה הודעה' : 'חסרים עיר ופרטים' })
  if (tooMany(req.ip)) return res.status(429).json({ error: 'יותר מדי שליחות, נסו שוב מאוחר יותר' })
  try {
    await Suggestion.create(data)
    res.status(201).json({ ok: true })
  } catch (e) {
    res.status(e.name === 'ValidationError' ? 400 : 500).json({ error: 'לא ניתן לשמור את ההצעה' })
  }
})

router.get('/', async (req, res) => {
  const token = process.env.ADMIN_TOKEN
  if (!token || req.get('authorization') !== `Bearer ${token}`) return res.status(401).json({ error: 'אין הרשאה' })
  res.json(await Suggestion.find().sort({ createdAt: -1 }).limit(500).lean())
})

export default router
