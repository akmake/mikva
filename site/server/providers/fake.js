// ספק תשלום מדומה, לבדיקת כל המסלול בלי כסף. חסום ב־production.
// ספק אמיתי צריך לממש את אותן שלוש פעולות: createCheckout, parseEvent, cancel.
import crypto from 'node:crypto'

export function fakeProvider({ siteUrl, secret = crypto.randomBytes(32).toString('hex') }) {
  const sign = (body) => crypto.createHmac('sha256', secret).update(body).digest('hex')
  const canceled = new Set()
  return {
    name: 'fake',
    async createCheckout({ orderId }) {
      return { url: `${siteUrl}/fake-pay?order=${encodeURIComponent(orderId)}` }
    },
    // אירוע מתקבל רק אם החתימה נכונה; לעולם לא סומכים על תוכן שלא אומת
    async parseEvent({ headers, rawBody }) {
      const given = Buffer.from(String(headers['x-signature'] ?? ''), 'utf8')
      const want = Buffer.from(sign(rawBody), 'utf8')
      if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) throw new Error('bad signature')
      return JSON.parse(rawBody)
    },
    async cancel(ref) { canceled.add(ref) },
    canceled,
    signedRequest(event) {
      const rawBody = JSON.stringify(event)
      return { headers: { 'x-signature': sign(rawBody) }, rawBody }
    },
  }
}
