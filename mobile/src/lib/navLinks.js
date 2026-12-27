import { AppleMapsLogo, GoogleMapsLogo, WazeLogo } from '../ui/NavLogos'

// כשהנקודה במפה משוערת (לפי רחוב או יישוב) מנווטים לפי הכתובת ולא לפי הנקודה
export function navLinks(m) {
  const ll = `${m.lat},${m.lng}`
  if (m.geoPrecision !== 'exact') {
    const q = encodeURIComponent([m.address, String(m.address ?? '').includes(m.city) ? '' : m.city].filter(Boolean).join(', '))
    return [
      { key: 'waze', name: 'Waze', Logo: WazeLogo, href: `https://waze.com/ul?q=${q}&navigate=yes` },
      { key: 'google', name: 'Google Maps', Logo: GoogleMapsLogo, href: `https://www.google.com/maps/search/?api=1&query=${q}` },
      { key: 'apple', name: 'Apple Maps', Logo: AppleMapsLogo, href: `https://maps.apple.com/?q=${q}` },
    ]
  }
  return [
    { key: 'waze', name: 'Waze', Logo: WazeLogo, href: m.waze || `https://waze.com/ul?ll=${ll}&navigate=yes` },
    { key: 'google', name: 'Google Maps', Logo: GoogleMapsLogo, href: m.googleMaps || `https://www.google.com/maps/dir/?api=1&destination=${ll}` },
    { key: 'apple', name: 'Apple Maps', Logo: AppleMapsLogo, href: `https://maps.apple.com/?daddr=${ll}&dirflg=d` },
  ]
}
