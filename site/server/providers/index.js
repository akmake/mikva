import { fakeProvider } from './fake.js'

export function createProvider(config) {
  if (config.provider === 'fake') return fakeProvider({ siteUrl: config.siteUrl })
  throw new Error(`אין מתאם לספק התשלום "${config.provider}"`)
}
