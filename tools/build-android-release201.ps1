throw 'RETIRED_ANDROID_DELIVERY_WRAPPER: This historical automatic-build-and-copy entry is disabled. Use native/android/build.ps1 -Release (package gate), verify-apk.py upgrade verification, register candidate artifacts/proof per docs/workflow.md, then workflow gate deliver and the current delivery entry.'
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Desktop') { throw 'Use Windows PowerShell 5.1' }
$env:PSModulePath = Join-Path $PSHOME 'Modules'
Import-Module Microsoft.PowerShell.Management, Microsoft.PowerShell.Utility
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$signRoot = Join-Path $env:USERPROFILE '.android/ark-moba-signing'
$sign = Get-Content -LiteralPath (Join-Path $signRoot 'signing.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$env:ARK_ANDROID_KEYSTORE_PASSWORD = $sign.password
$env:ARK_ANDROID_KEY_PASSWORD = $sign.password
$out = Join-Path $env:LOCALAPPDATA 'Temp/ark-release201-android-final-20261111-c8e1a59b'
$javaHome201 = Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
$node201 = 'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe'
$python201 = Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
$sdk201 = Join-Path $env:USERPROFILE 'dev/android-sdk'
try {
 & (Join-Path $repo 'native/android/build.ps1') -GameDir (Join-Path $repo 'game') -OutputRoot $out -SdkRoot $sdk201 -JavaHome $javaHome201 -NodePath $node201 -PythonPath $python201 -Release -KeystorePath (Join-Path $signRoot 'release.jks') -KeyAlias $sign.alias -ExpectedSignerSHA256 '23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'
 $previous = Get-Content -LiteralPath (Join-Path $repo 'reports/release200/android-release.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 & $python201 (Join-Path $repo 'native/android/verify-apk.py') --output-root $out --sdk $sdk201 --java (Join-Path $javaHome201 'bin/java.exe') --previous-apk $previous.apk --expected-signer-sha256 '23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'
 if ($LASTEXITCODE -ne 0) { throw 'APK continuity verification failed' }
} finally {
 $env:ARK_ANDROID_KEYSTORE_PASSWORD = $null
 $env:ARK_ANDROID_KEY_PASSWORD = $null
 $sign = $null
}
