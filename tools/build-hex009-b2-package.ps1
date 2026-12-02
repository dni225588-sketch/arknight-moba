param([Parameter(Mandatory=$true)][ValidateSet('pc','android')][string]$Platform)
$ErrorActionPreference='Stop'
$env:PSModulePath=[IO.Path]::Combine($PSHOME,"Modules")+";"+[Environment]::GetEnvironmentVariable("PSModulePath","Machine")
if ($PSVersionTable.PSVersion.ToString() -notlike '5.1.*') { throw 'Use Windows PowerShell 5.1.' }
$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$node=(Get-Command node.exe -ErrorAction Stop).Source
$packageRoot=Join-Path $repo '.local/package207'
$native=Join-Path $packageRoot ('native-b2/'+$Platform)
$output=Join-Path $packageRoot ($Platform+'-build-b2')
$meta=Get-Content (Join-Path $repo 'docs/releases/HEX-009-b2-source.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$game=Join-Path $repo $meta.game
if (Test-Path -LiteralPath $output) {throw ('Existing output: '+$output)}
& $node (Join-Path $PSScriptRoot 'hex209-b2-gate.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Frozen source validation failed.' }
$prepared=Get-Content (Join-Path $native 'preparation.json') -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($entry in $prepared.files.PSObject.Properties) {
  $actual=(Get-FileHash -LiteralPath (Join-Path $native $entry.Name) -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $entry.Value.sha256) { throw ('Staging changed: '+$entry.Name) }
}
if ($Platform -eq 'pc') {
  & (Join-Path $native 'build.ps1') -GameRoot $game -OutputRoot $output -NodeExe $node -Preview
  if ($LASTEXITCODE -ne 0) {throw 'Windows build failed.'}
} else {
  $java=Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
  $sdk=Join-Path $env:USERPROFILE 'dev/android-sdk'
  $python=Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
  $signDirectory=Join-Path $env:USERPROFILE '.android/ark-moba-preview-signing'
  $sign=Get-Content -Raw -LiteralPath (Join-Path $signDirectory 'signing.json') | ConvertFrom-Json
  if ($sign.applicationId -ne 'cn.prts.arknightmoba.hexpreview' -or $sign.keystore -ne 'preview.jks') {throw 'Existing preview signer does not match.'}
  $previous=Get-Content (Join-Path $repo 'docs/releases/2.0.6-preview.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $expected=$previous.platforms.android.signerSHA256
  if ($expected -notmatch '^[a-fA-F0-9]{64}$') {throw 'Missing prior preview signer digest.'}
  $env:ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD=$sign.password
  try {
    & (Join-Path $native 'build.ps1') -GameDir $game -OutputRoot $output -SdkRoot $sdk -JavaHome $java -NodePath $node -PythonPath $python -PreviewSigned -KeystorePath (Join-Path $signDirectory $sign.keystore) -KeyAlias $sign.alias -StorePassEnv ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD -KeyPassEnv ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD -ExpectedSignerSHA256 $expected
    if ($LASTEXITCODE -ne 0) {throw 'Android build failed.'}
    & $python -B (Join-Path $native 'verify-apk.py') --output-root $output --sdk $sdk --java (Join-Path $java 'bin/java.exe') --expected-signer-sha256 $expected
    if ($LASTEXITCODE -ne 0) {throw 'Android verification failed.'}
  } finally {
    $env:ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD=$null
    $sign=$null
  }
}
