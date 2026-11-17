param(
 [string]$GameDir,
 [string]$OutputRoot,
 [string]$DeliveryDir,
 [string]$ExpectedRuntimeSHA256 = '44c555813dc1337f80ae263d33a89ff8bb0e1b62b87a1c28562746476bb2729c',
 [string]$ExpectedManifestSHA256 = 'ad436afb14977d3cbca04c0bf13ed5895c617932116d22629c27a15be1966440'
)
throw 'RETIRED_ANDROID_DELIVERY_WRAPPER: This historical automatic-build-and-copy entry is disabled. Use native/android/build.ps1 -Release (package gate), verify-apk.py upgrade verification, register candidate artifacts/proof per docs/workflow.md, then workflow gate deliver and the current delivery entry.'
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5 -or $PSVersionTable.PSVersion.Minor -ne 1) { throw 'Use Windows PowerShell 5.1' }
$env:PSModulePath = Join-Path $PSHOME 'Modules'
Import-Module Microsoft.PowerShell.Management, Microsoft.PowerShell.Utility
$repo202 = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $GameDir) { $GameDir = Join-Path $repo202 'game' }
if (-not $OutputRoot) { $OutputRoot = Join-Path $env:LOCALAPPDATA ('Temp/ark-release202-android-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8)) }
if (-not $DeliveryDir) { $DeliveryDir = Join-Path $env:USERPROFILE 'Desktop/项目/Arknight MOBA/灰烬交汇_v2.0.2' }
$game202 = [IO.Path]::GetFullPath($GameDir)
$out202 = [IO.Path]::GetFullPath($OutputRoot)
if (Test-Path -LiteralPath $out202) { throw 'Release output must be fresh; do not reuse or delete an existing stage.' }
$javaHome202 = Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
$node202 = 'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe'
$python202 = Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
$sdk202 = Join-Path $env:USERPROFILE 'dev/android-sdk'
$cert202 = '23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'
$previous202 = Get-Content -LiteralPath (Join-Path $repo202 'reports/release201/android-release.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $previous202.passed -or $previous202.versionCode -ne 2000100 -or $previous202.signerSHA256 -ne $cert202 -or -not (Test-Path -LiteralPath $previous202.file -PathType Leaf)) { throw 'Previous 2.0.1 APK receipt is invalid or missing.' }
$preflight202 = @'
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),repo=process.argv[1],game=fs.realpathSync.native(process.argv[2]),out=process.argv[3],sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),R=require(path.join(repo,'tools/release197-source.cjs'));
const outputParent=fs.realpathSync.native(path.dirname(out));assert(path.parse(outputParent).root.toLowerCase()==='c:\\','Android staging must be physically on C:');assert(!fs.existsSync(out));
const serial=R.serialLoader(game,fs.readFileSync(path.join(game,'moba_single.html'),'utf8')),group=serial.groups.find(g=>/runtime-05-/.test(g.runtime));assert(group);const runtimeSHA256=sha(path.join(game,group.runtime)),manifestSHA256=sha(path.join(game,'assets-manifest.json'));assert.equal(runtimeSHA256,process.argv[4]);assert.equal(manifestSHA256,process.argv[5]);console.log(JSON.stringify({runtime:group.runtime,runtimeSHA256,manifestSHA256,assets:Object.keys(JSON.parse(fs.readFileSync(path.join(game,'assets-manifest.json'),'utf8'))).length}));
'@
$gameReceiptText202 = & $node202 -e $preflight202 $repo202 $game202 $out202 $ExpectedRuntimeSHA256 $ExpectedManifestSHA256
if ($LASTEXITCODE -ne 0) { throw 'Canonical 2.0.2 preflight failed.' }
$gameReceipt202 = $gameReceiptText202 | ConvertFrom-Json
$signRoot202 = Join-Path $env:USERPROFILE '.android/ark-moba-signing'
$sign202 = $null
try {
 $sign202 = Get-Content -LiteralPath (Join-Path $signRoot202 'signing.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if (-not $sign202.password -or -not $sign202.alias) { throw 'Local signing configuration is incomplete.' }
 $env:ARK_ANDROID_KEYSTORE_PASSWORD = $sign202.password
 $env:ARK_ANDROID_KEY_PASSWORD = $sign202.password
 & (Join-Path $repo202 'native/android/build.ps1') -GameDir $game202 -OutputRoot $out202 -SdkRoot $sdk202 -JavaHome $javaHome202 -NodePath $node202 -PythonPath $python202 -Release -KeystorePath (Join-Path $signRoot202 'release.jks') -KeyAlias $sign202.alias -ExpectedSignerSHA256 $cert202
 & $python202 -B (Join-Path $repo202 'native/android/verify-apk.py') --output-root $out202 --sdk $sdk202 --java (Join-Path $javaHome202 'bin/java.exe') --previous-apk $previous202.file --expected-signer-sha256 $cert202
 if ($LASTEXITCODE -ne 0) { throw 'APK upgrade continuity verification failed.' }
 $build202 = Get-Content -LiteralPath (Join-Path $out202 'verification/build.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 $verify202 = Get-Content -LiteralPath (Join-Path $out202 'verification/apk-integrity.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if (-not $verify202.passed -or $build202.version -ne '2.0.2' -or $build202.versionCode -ne 2000200 -or $verify202.signerSHA256 -ne $cert202 -or $verify202.previousVersionCode -ne 2000100) { throw 'Final release verification fields differ.' }
 if (-not (Test-Path -LiteralPath $DeliveryDir)) { New-Item -ItemType Directory -Path $DeliveryDir | Out-Null }
 $delivery202 = Join-Path $DeliveryDir '灰烬交汇_v2.0.2_安卓.apk'
 if (Test-Path -LiteralPath $delivery202) { throw 'Delivery APK already exists; no file was overwritten.' }
 Copy-Item -LiteralPath $build202.apk -Destination $delivery202
 if ((Get-FileHash -LiteralPath $delivery202 -Algorithm SHA256).Hash.ToLowerInvariant() -ne $build202.sha256) { throw 'Delivered APK hash differs.' }
 $report202 = @{ passed=$true;version='2.0.2';versionCode=2000200;packageId='cn.prts.arknightmoba';file=[IO.Path]::GetFullPath($delivery202);bytes=(Get-Item -LiteralPath $delivery202).Length;sha256=$build202.sha256;signerSHA256=$cert202;previousVersionCode=2000100;previousAPK=$previous202.file;upgradeContinuityVerified=$true;actualAndroidDeviceTested=$false;verification=$verify202;assetSnapshotSHA256=$build202.assetSnapshotSHA256;sourceSnapshotSHA256=$build202.sourceSnapshotSHA256;runtime=$gameReceipt202.runtime;runtimeSHA256=$gameReceipt202.runtimeSHA256;manifestSHA256=$gameReceipt202.manifestSHA256;assets=$gameReceipt202.assets;stage=$out202;buildHost=$build202.buildHost }
 $reportDir202 = Join-Path $repo202 'reports/release202'
 if (-not (Test-Path -LiteralPath $reportDir202)) { New-Item -ItemType Directory -Path $reportDir202 | Out-Null }
 [IO.File]::WriteAllText((Join-Path $reportDir202 'android-release.json'),($report202 | ConvertTo-Json -Depth 12)+[Environment]::NewLine,[Text.UTF8Encoding]::new($false))
 Write-Output ('Release 2.0.2 APK verified and copied: ' + $delivery202)
} finally {
 $env:ARK_ANDROID_KEYSTORE_PASSWORD = $null
 $env:ARK_ANDROID_KEY_PASSWORD = $null
 $sign202 = $null
}
