// גיבוי: כל הנתונים בקובץ אחד, מוצפן בסיסמה (AES-GCM). בלי הסיסמה אין דרך לפתוח אותו.
import { Capacitor } from '@capacitor/core'
import { exportDb, importDb } from './localStore'
import { backupKey, openWithKey, parseSealed, sealWithKey } from './sealed'
import { resetSyncBase } from './sync'

export { backupKey, sealWithKey }

export async function sealBackup(db, password) {
  const { key, salt } = await backupKey(password)
  return sealWithKey(db, key, salt)
}

export async function openBackup(text, password) {
  const { salt } = parseSealed(text)
  return openWithKey(text, (await backupKey(password, salt)).key)
}

// שומר את הקובץ: בטלפון פותחים את תפריט השיתוף (Drive, קבצים, מייל), בדפדפן מורידים.
// שם הקובץ לא מגלה על מה מדובר.
export async function saveBackup(password) {
  const text = await sealBackup(await exportDb(), password)
  const name = `backup-${new Date().toISOString().slice(0, 10)}.bak`
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ files: [uri] })
    return
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export async function restoreBackup(db) {
  await resetSyncBase()
  await importDb(db)
}
