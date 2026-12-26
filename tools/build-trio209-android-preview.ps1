param([string]$OutputDir)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if(-not $OutputDir){$OutputDir=Join-Path $root '.local/trio209-b2-package/android-build'}
$nodeBin='D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe'
& $nodeBin (Join-Path $PSScriptRoot 'prepare-trio209-android.cjs')
if($LASTEXITCODE){throw 'Source preparation failed'}
$privateDir=Join-Path $env:USERPROFILE '.android/ark-moba-preview-signing'
$profileData=(Get-Content -LiteralPath (Join-Path $privateDir 'signing.json') -Raw -Encoding UTF8 | ConvertFrom-Json)
if($profileData.applicationId -ne 'cn.prts.arknightmoba.hexpreview' -or $profileData.keystore -ne 'preview.jks'){throw 'Preview signing identity mismatch'}
$cert='727dc5c837b5ae28b72f7d544e0027cd1aca55af9a9ebf33cdd6a5aeddca8d20'
try{
 $env:ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD=$profileData.password
 & (Join-Path $root '.local/trio209-b2-package/native/android/build.ps1') -GameDir (Join-Path $root '.local/trio209/game-b2') -OutputRoot $OutputDir -NodePath $nodeBin -PythonPath (Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe') -SdkRoot (Join-Path $env:USERPROFILE 'dev/android-sdk') -JavaHome (Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8') -PreviewSigned -KeyAlias $profileData.alias -KeystorePath (Join-Path $privateDir 'preview.jks') -StorePassEnv ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD -KeyPassEnv ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD -ExpectedSignerSHA256 $cert
 if($LASTEXITCODE){throw 'Build failed'}
} finally { $env:ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD=$null; $profileData=$null }
