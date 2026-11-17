param([string]$GameDir,[string]$OutputRoot)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5){throw 'Use Windows PowerShell 5.1.'}
$repo205=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if(-not$GameDir -or -not$OutputRoot){throw 'Explicit frozen GameDir and fresh OutputRoot required.'}
$node205='D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe'
$native205=Join-Path $repo205 '.local/release205/native-b2/android'
$sdk205=Join-Path $env:USERPROFILE 'dev/android-sdk'
$java205=Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
$python205=Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
$cert205='23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'
$old205=Get-Content -LiteralPath (Join-Path $repo205 'docs/releases/2.0.4.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$previous205=$old205.platforms.android.file
if(-not$old205.passed -or -not(Test-Path -LiteralPath $previous205 -PathType Leaf)){throw 'Previous delivered APK missing.'}
if((Get-FileHash -LiteralPath $previous205 -Algorithm SHA256).Hash.ToLowerInvariant() -ne $old205.platforms.android.sha256){throw 'Previous delivered APK digest differs from its frozen receipt.'}
if(Test-Path -LiteralPath $OutputRoot){throw 'Fresh build output required.'}
$signRoot205=Join-Path $env:USERPROFILE '.android/ark-moba-signing'
$sign205=$null
try {
 $sign205=Get-Content -LiteralPath (Join-Path $signRoot205 'signing.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if(-not$sign205.password -or -not$sign205.alias){throw 'Signing config incomplete.'}
 $env:ARK_ANDROID_KEYSTORE_PASSWORD=$sign205.password
 $env:ARK_ANDROID_KEY_PASSWORD=$sign205.password
 & (Join-Path $native205 'build.ps1') -GameDir $GameDir -OutputRoot $OutputRoot -SdkRoot $sdk205 -JavaHome $java205 -NodePath $node205 -PythonPath $python205 -Release -KeystorePath (Join-Path $signRoot205 'release.jks') -KeyAlias $sign205.alias -ExpectedSignerSHA256 $cert205
 if($LASTEXITCODE -ne 0){throw 'Android build failed.'}
 & $python205 -B (Join-Path $native205 'verify-apk.py') --output-root $OutputRoot --sdk $sdk205 --java (Join-Path $java205 'bin/java.exe') --previous-apk $previous205 --expected-signer-sha256 $cert205
 if($LASTEXITCODE -ne 0){throw 'Android independent verification failed.'}
 $v205=Get-Content -LiteralPath (Join-Path $OutputRoot 'verification/apk-integrity.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if(-not$v205.passed -or $v205.version -ne '2.0.5' -or $v205.versionCode -ne 2000500 -or $v205.previousVersionCode -ne 2000400 -or $v205.signerSHA256 -ne $cert205){throw 'Android release identity/upgrade mismatch.'}
 Write-Output 'Android 2.0.5 signed package and 2.0.4 upgrade integrity verified. No delivery or deployment performed.'
} finally {
 $env:ARK_ANDROID_KEYSTORE_PASSWORD=$null
 $env:ARK_ANDROID_KEY_PASSWORD=$null
 $sign205=$null
}
