import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' → relative asset paths so the built bundle loads from Capacitor's
// file:// WebView. dev server (browser) proxies /api to the local backend.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 3100,
    fs: { allow: ['..'] }, // נוסח מדיניות הפרטיות משותף עם site/
    // קבצי הבנייה של אנדרואיד ננעלים בזמן cap sync ומפילים את שרת הפיתוח
    watch: { ignored: ['**/android/**'] },
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
