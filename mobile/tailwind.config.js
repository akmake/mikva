/** @type {import('tailwindcss').Config} */
// מערכת העיצוב של האפליקציה: לבן, דיו חצילי, ואקסנט סגול דמדומים (כמו מסך הבית).
// צבעי המצב ההלכתי (דם/הפסק/חשש/ספירה/טהרה/מקווה) נשארים נבדלים וברורים.
// כל הערכים כאן — אין צבעי Tailwind גולמיים במסכים.
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: '#f6f4f8', // רקע
          deep: '#ebe6f0',
          raised: '#ffffff', // גיליונות
          bright: '#ffffff',
        },
        ink: {
          DEFAULT: '#24122f',
          soft: '#54445f',
          mute: '#7d6e87',
          faint: '#c4bacb',
        },
        rule: {
          DEFAULT: '#e9e4ed',
          strong: '#24122f',
        },
        // אקסנט ראשי: סגול דמדומים
        rose: { DEFAULT: '#46336a', deep: '#35254f', tint: '#d9cfe8', wash: '#efeaf6' },
        night: {
          DEFAULT: '#2E1D3A', // לילה — חציל עמוק
          soft: '#42304F',
          text: '#F4E6EA',
        },
        // סמנטיים
        blood:   { DEFAULT: '#a8213f', tint: '#efc3d0', wash: '#f8e1e8' },
        hefsek:  { DEFAULT: '#a8700a', tint: '#f9dc8c', wash: '#fdf1dc' },
        concern: { DEFAULT: '#b85a0a', tint: '#fbc795', wash: '#fdead9' },
        count:   { DEFAULT: '#177183', tint: '#a4dde7', wash: '#e3f4f6' },
        tahor:   { DEFAULT: '#2b7a5a', tint: '#c2e5d1', wash: '#def1e6' },
        mikveh:  { DEFAULT: '#136777', tint: '#a4dde7', wash: '#e3f4f6' },
      },
      fontFamily: {
        serif: ['Bellefair', '"Frank Ruhl Libre"', 'Georgia', 'serif'],
        sans: ['Heebo', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        micro: ['11px', { lineHeight: '14px', letterSpacing: '0.06em' }],
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '14px',
        md: '16px',
        lg: '20px',
        sheet: '28px',
      },
      boxShadow: {
        sheet: '0 -1px 0 #EBD3D8, 0 -18px 48px -12px rgba(59,31,47,0.35)',
        lift: '0 1px 0 rgba(147,65,106,0.05), 0 10px 24px -12px rgba(147,65,106,0.35)',
        card: '0 1px 0 rgba(255,255,255,0.9) inset, 0 8px 22px -14px rgba(147,65,106,0.35)',
      },
      spacing: {
        safeb: 'env(safe-area-inset-bottom)',
        safet: 'env(safe-area-inset-top)',
      },
    },
  },
  plugins: [],
}
