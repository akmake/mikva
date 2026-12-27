// ארץ ישראל או חוץ לארץ: קובע את יום טוב שני של גלויות, ימים שאסורים במלאכה,
// והדלקת נרות. ההגדרה של המשתמשת גוברת; "אוטומטי" נקבע לפי המיקום.

export const inIsraelCoords = ({ lat, lng }) => lat > 29.3 && lat < 33.5 && lng > 34.1 && lng < 36

export function isAbroad(region, location) {
  if (region === 'abroad') return true
  if (region === 'israel') return false
  return !!location && !inIsraelCoords(location)
}
