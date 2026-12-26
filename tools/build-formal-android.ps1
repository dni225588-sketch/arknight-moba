[CmdletBinding()]
param([string]$OutputRoot)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5){throw 'Use Windows PowerShell 5.1'}
$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$nodeBin=(Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$python=Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
$sdk=Join-Path $env:USERPROFILE 'dev/android-sdk'
$jdk=Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
$profileFile=& $nodeBin (Join-Path $PSScriptRoot 'formal-release-profile.cjs')
if($LASTEXITCODE -ne 0){throw 'Active native release profile is unavailable'}
$releaseProfile=Get-Content -LiteralPath $profileFile -Raw -Encoding UTF8 | ConvertFrom-Json
$game=Join-Path $repo $releaseProfile.game
$work=Join-Path $repo $releaseProfile.work
$native=Join-Path $work 'native-android'
if(-not $OutputRoot){$OutputRoot=Join-Path $work 'android-build'}
$appName='cn.prts.arknightmoba'
$cert='23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'
$previous=Get-Content -LiteralPath (Join-Path $repo $releaseProfile.previousOfficial) -Raw -Encoding UTF8 | ConvertFrom-Json
if(-not $previous.passed -or (Get-FileHash -LiteralPath $previous.platforms.android.file).Hash.ToLowerInvariant() -ne $previous.platforms.android.sha256){throw 'Previous formal APK identity mismatch'}
$gateText = & $nodeBin (Join-Path $PSScriptRoot 'workflow.cjs') gate --phase=package ('--game='+$game) --platform=android
if($LASTEXITCODE -ne 0){throw 'Android package gate failed'}
$gate=($gateText -join [Environment]::NewLine) | ConvertFrom-Json
if(-not $gate.passed -or $gate.version -ne $releaseProfile.version){throw 'Android gate not approved for this version'}
$report=Get-Content -LiteralPath (Join-Path (Join-Path $repo $releaseProfile.reports) 'android/native-source.json') -Encoding UTF8 -Raw | ConvertFrom-Json
if($report.runtimeSHA256 -ne $gate.runtimeSHA256 -or $report.applicationId -ne $appName){throw 'Native source evidence mismatch'}
$signDir=Join-Path $env:USERPROFILE '.android/ark-moba-signing'
try{
 if(-not (Test-Path -LiteralPath (Join-Path $OutputRoot 'verification/build.json'))){
   $signingProfile=Get-Content -LiteralPath (Join-Path $signDir 'signing.json') -Encoding UTF8 -Raw | ConvertFrom-Json
   if(-not $signingProfile.password -or -not $signingProfile.alias){throw 'Formal Android signing profile is incomplete'}
   $env:ARK_ANDROID_NATIVE_RELEASE_STORE_PASS=$signingProfile.password
   $env:ARK_ANDROID_NATIVE_RELEASE_KEY_PASS=$signingProfile.password
   & (Join-Path $native 'build.ps1') -GameDir $game -OutputRoot $OutputRoot -SdkRoot $sdk -JavaHome $jdk -NodePath $nodeBin -PythonPath $python -Release -KeystorePath (Join-Path $signDir 'release.jks') -KeyAlias $signingProfile.alias -ExpectedSignerSHA256 $cert -StorePassEnv ARK_ANDROID_NATIVE_RELEASE_STORE_PASS -KeyPassEnv ARK_ANDROID_NATIVE_RELEASE_KEY_PASS
   if($LASTEXITCODE -ne 0){throw 'Native SDK build failed'}
 }
} finally {
 $env:ARK_ANDROID_NATIVE_RELEASE_STORE_PASS=$null
 $env:ARK_ANDROID_NATIVE_RELEASE_KEY_PASS=$null
 $signingProfile=$null
}
& $python -B (Join-Path $native 'verify-apk.py') --output-root $OutputRoot --sdk $sdk --java (Join-Path $jdk 'bin/java.exe') --previous-apk $previous.platforms.android.file --expected-signer-sha256 $cert
if($LASTEXITCODE -ne 0){throw 'Native signature, upgrade or APK verification failed'}
& $python -B (Join-Path $PSScriptRoot 'verify-formal-android.py') --build-dir $OutputRoot
if($LASTEXITCODE -ne 0){throw 'Independent APK contents or fingerprint mismatch'}
