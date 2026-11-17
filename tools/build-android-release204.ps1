param([string]$GameDir,[string]$OutputRoot)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5){throw 'Use Windows PowerShell 5.1.'}
$repo204=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if(-not$GameDir -or -not$OutputRoot){throw 'Explicit frozen GameDir and fresh OutputRoot required.'}
$node204='D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe'
$native204=Join-Path $repo204 '.local/release204/native/android'
$sdk204=Join-Path $env:USERPROFILE 'dev/android-sdk'
$java204=Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
$python204=Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
$cert204='23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'
$old204=Get-Content -LiteralPath (Join-Path $repo204 'docs/releases/2.0.3.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$previous204=$old204.platforms.android.file
if(-not$old204.passed -or -not(Test-Path -LiteralPath $previous204 -PathType Leaf)){throw 'Previous delivered APK missing.'}
if(Test-Path -LiteralPath $OutputRoot){throw 'Fresh build output required.'}
$signRoot204=Join-Path $env:USERPROFILE '.android/ark-moba-signing'
$sign204=$null
try {
 $sign204=Get-Content -LiteralPath (Join-Path $signRoot204 'signing.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if(-not$sign204.password -or -not$sign204.alias){throw 'Signing config incomplete.'}
 $env:ARK_ANDROID_KEYSTORE_PASSWORD=$sign204.password
 $env:ARK_ANDROID_KEY_PASSWORD=$sign204.password
 & (Join-Path $native204 'build.ps1') -GameDir $GameDir -OutputRoot $OutputRoot -SdkRoot $sdk204 -JavaHome $java204 -NodePath $node204 -PythonPath $python204 -Release -KeystorePath (Join-Path $signRoot204 'release.jks') -KeyAlias $sign204.alias -ExpectedSignerSHA256 $cert204
 if($LASTEXITCODE -ne 0){throw 'Android build failed.'}
 & $python204 -B (Join-Path $native204 'verify-apk.py') --output-root $OutputRoot --sdk $sdk204 --java (Join-Path $java204 'bin/java.exe') --previous-apk $previous204 --expected-signer-sha256 $cert204
 if($LASTEXITCODE -ne 0){throw 'Android independent verification failed.'}
 $v204=Get-Content -LiteralPath (Join-Path $OutputRoot 'verification/apk-integrity.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if(-not$v204.passed -or $v204.version -ne '2.0.4' -or $v204.versionCode -ne 2000400 -or $v204.previousVersionCode -ne 2000300 -or $v204.signerSHA256 -ne $cert204){throw 'Android release identity/upgrade mismatch.'}
 Write-Output 'Android 2.0.4 signed package and 2.0.3 upgrade integrity verified. No delivery or deployment performed.'
} finally {
 $env:ARK_ANDROID_KEYSTORE_PASSWORD=$null
 $env:ARK_ANDROID_KEY_PASSWORD=$null
 $sign204=$null
}
