import { isEn } from '../lib/i18n'
// סט אייקונים אחיד: קו 1.5, פינות עגולות, גריד 24. ללא אימוג'י וללא ספריית אייקונים.
const P = {
  sun: (
    <>
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M18.2 5.8l-1.5 1.5M7.3 16.7l-1.5 1.5" />
    </>
  ),
  moon: <path d="M19.6 14.6A8 8 0 0 1 9.4 4.4a8 8 0 1 0 10.2 10.2Z" />,
  sunrise: (
    <>
      <path d="M6.4 17a5.6 5.6 0 0 1 11.2 0" />
      <path d="M3 17h18M12 5.4v2.2M5.3 8.9l1.5 1.5M18.7 8.9l-1.5 1.5M8 20.5h8" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="1.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  pin: (
    <>
      <path d="M19 10.2c0 5.4-7 10.8-7 10.8s-7-5.4-7-10.8a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10.2" r="2.4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.3 4.3L19 7" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  chevR: <path d="m9 5 7 7-7 7" />,
  chevL: <path d="m15 5-7 7 7 7" />,
  gift: (
    <>
      <rect x="4" y="9" width="16" height="11" rx="1.6" />
      <path d="M3 9h18M12 9v11M12 9C9 9 7.4 7.8 7.6 6.2 7.9 4 11 4.6 12 9Zm0 0c3 0 4.6-1.2 4.4-2.8C16.1 4 13 4.6 12 9Z" />
    </>
  ),
  chevD: <path d="m5 9 7 7 7-7" />,
  drop: <path d="M12 3.2c3.3 4 5.6 6.8 5.6 9.8a5.6 5.6 0 0 1-11.2 0c0-3 2.3-5.8 5.6-9.8Z" />,
  wave: (
    <>
      <path d="M3 10c2.2 0 2.2-2 4.5-2S9.800 10 12 10s2.300-2 4.500-2S18.800 10 21 10" />
      <path d="M3 16c2.200 0 2.200-2 4.500-2S9.800 16 12 16s2.300-2 4.500-2S18.800 16 21 16" />
    </>
  ),
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4.5 7.5 7.5 6 7.5-6" /></>,
  chart: <path d="M5 20v-7M12 20V5M19 20v-10M3 20h18" />,
  list: (
    <>
      <path d="M10 6.5h10M10 12h10M10 17.5h10" />
      <path d="m3.800 6.500 1.100 1.100 2-2.200M3.800 12l1.100 1.100 2-2.200M3.800 17.500l1.100 1.100 2-2.200" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.500v5.200" />
      <circle cx="12" cy="16.200" r=".6" fill="currentColor" />
    </>
  ),
  trash: <path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7M10.200 11v5.500M13.800 11v5.500" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.200" />
      <path d="m20 20-4.500-4.500" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h5.500a3.500 3.500 0 0 0 0-7h-3a3.500 3.500 0 0 1 0-7H16" />
    </>
  ),
  phone: <path d="M6.600 3.500h3l1.400 4-2 1.300a11 11 0 0 0 5.200 5.200l1.300-2 4 1.400v3A2.500 2.500 0 0 1 17 18.900 14 14 0 0 1 5.100 7a2.500 2.500 0 0 1 1.500-3.500Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 7.500V12l3 2" />
    </>
  ),
  home: <path d="M4 11.2 12 4l8 7.2M6 9.800V20h4.200v-5.500h3.600V20H18V9.800" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M10.4 3.5h3.2l.5 2.2 1.700.9 2-1.100 2.300 2.300-1.100 2 .9 1.700 2.200.5v3.200l-2.200.5-.9 1.700 1.100 2-2.300 2.300-2-1.100-1.700.9-.5 2.200h-3.200l-.5-2.200-1.700-.9-2 1.100-2.300-2.300 1.100-2-.9-1.700-2.200-.5v-3.200l2.200-.5.9-1.700-1.100-2L6.200 4.500l2 1.100 1.700-.9Z" />
    </>
  ),
  undo: <path d="M9 7 4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2" />,
}

// חצים של "קדימה/אחורה" מתהפכים כשהכתיבה משמאל לימין
const MIRROR = { chevL: 'chevR', chevR: 'chevL' }

export default function Icon({ name, size = 20, stroke = 1.5, className = '', ...rest }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {P[(isEn && MIRROR[name]) || name]}
    </svg>
  )
}
