import { useEffect, useRef } from 'react'
import { useAccount } from '../account/AccountGate'
import { useApp } from '../AppState'
import { appSync, runSync, syncAvailable } from '../lib/sync'

export default function SyncRunner() {
  const account = useAccount()
  const app = useApp()
  const latest = useRef({})
  latest.current = { account, refresh: app.refresh }
  const uid = account.enabled ? account.user?.uid : null

  useEffect(() => {
    if (!uid || !syncAvailable) return
    return runSync(appSync(uid, () => latest.current.account.getToken()), () => latest.current.refresh())
  }, [uid])

  return null
}
