import { config, productionProblems } from './config.js'
import { createApp } from './app.js'
import { createVerifier } from './auth.js'
import { createProvider } from './providers/index.js'
import { fileStore, mongoStore } from './store.js'

const problems = productionProblems(config)
if (problems.length) {
  console.error('לא ניתן להפעיל ב־production:', problems.join(' · '))
  process.exit(1)
}

const store = config.mongoUri ? await mongoStore(config.mongoUri) : fileStore()
const app = createApp({ config, store, provider: createProvider(config), verify: createVerifier(config) })

// בפיתוח (חשבונות ותשלום מדומים) מאזינים רק למחשב עצמו
app.listen(config.port, config.production ? undefined : 'localhost', () => {
  console.log(`site on ${config.siteUrl} | auth: ${config.devAuth ? 'dev' : 'firebase'} | payments: ${config.provider}`)
})
