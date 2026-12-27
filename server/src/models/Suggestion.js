import mongoose from 'mongoose'

// הצעה שנשלחה מהאפליקציה: רב או מקווה חסרים, או תיקון פרטים. ממתינה לבדיקה ידנית.
const text = (max) => ({ type: String, trim: true, maxlength: max, default: '' })

export default mongoose.model('Suggestion', new mongoose.Schema({
  kind: text(30),
  city: text(80),
  name: text(120),
  address: text(200),
  phone: text(40),
  details: text(1000),
  status: { type: String, enum: ['new', 'added', 'rejected'], default: 'new' },
}, { timestamps: true }))
