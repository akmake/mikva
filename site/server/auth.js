// מי הפונה: אימות Firebase ID token מול המפתחות הציבוריים של Google.
import { createRemoteJWKSet, jwtVerify } from 'jose'

const KEYS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'

export function createVerifier({ devAuth, firebase }) {
  if (devAuth) {
    return async (token) => {
      const email = token.startsWith('dev:') ? token.slice(4) : ''
      if (!email.includes('@')) throw new Error('bad dev token')
      return { uid: `dev-${email}`, email, authTime: Date.now() }
    }
  }
  const keys = createRemoteJWKSet(new URL(KEYS))
  return async (token) => {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ['RS256'],
      issuer: `https://securetoken.google.com/${firebase.projectId}`,
      audience: firebase.projectId,
    })
    if (!payload.sub) throw new Error('no subject')
    return { uid: payload.sub, email: payload.email ?? '', authTime: (payload.auth_time ?? 0) * 1000 }
  }
}
