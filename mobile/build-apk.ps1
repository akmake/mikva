# Builds the release APK (not debuggable). Without android/keystore.properties it is signed with the debug key.
# Run in a NORMAL terminal (PowerShell) -- not through an isolated tool shell.
#
#   powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
#
# Requires: Android SDK installed, and a JDK 21 (picked up from %USERPROFILE%\.jdks or Android Studio).

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Definition

# JDK 21 בדיוק (Capacitor 8 דורש 21, ו־Gradle לא רץ על Java 25 שמגיע עם Android Studio החדש)
$candidates = @(Get-ChildItem "$env:USERPROFILE\.jdks" -Directory -ErrorAction SilentlyContinue | ForEach-Object FullName) +
  "C:\Program Files\Android\Android Studio\jbr"
$jbr = $candidates | Where-Object {
  (Test-Path "$_\release") -and (Select-String -Path "$_\release" -Pattern '^JAVA_VERSION="21\.' -Quiet)
} | Select-Object -First 1
if (-not $jbr) { throw "JDK 21 not found -- install one (Android Studio > Gradle JDK > Download JDK)." }
$env:JAVA_HOME = $jbr
$env:Path = "$jbr\bin;$env:Path"

Write-Host "==> Collecting open source licences..." -ForegroundColor Cyan
Push-Location $here
try { node scripts/buildLicenses.mjs } finally { Pop-Location }

Write-Host "==> Building web bundle (vite)..." -ForegroundColor Cyan
npm --prefix "$here" run build

Write-Host "==> Syncing to Android (cap sync)..." -ForegroundColor Cyan
# חייב לרוץ מתוך תיקיית mobile — `npx --prefix` לא עובד עם cap ומשאיר את נכסי
# האנדרואיד ישנים (ה-APK נבנה עם dist ישן). Push-Location מבטיח סנכרון אמיתי.
Push-Location $here
try {
  npx cap sync android
  if ($LASTEXITCODE -ne 0) { throw "cap sync failed (exit $LASTEXITCODE)" }
} finally { Pop-Location }

Write-Host "==> Gradle assembleRelease..." -ForegroundColor Cyan
Push-Location "$here\android"
try {
  cmd /c ".\gradlew.bat clean assembleRelease"
  if ($LASTEXITCODE -ne 0) { throw "Gradle failed (exit $LASTEXITCODE)" }
} finally { Pop-Location }

$apk = Join-Path $here "android\app\build\outputs\apk\release\app-release.apk"
if (Test-Path $apk) {
  Write-Host "`nOK - APK ready:" -ForegroundColor Green
  Write-Host "   $apk" -ForegroundColor Green
} else {
  throw "Build finished but no APK at expected path: $apk"
}
