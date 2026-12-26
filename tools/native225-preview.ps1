[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$NodeBin)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$work=Join-Path $root '.local/rel225/preview'
$private=Join-Path $env:USERPROFILE '.android/ark-moba-preview-signing'
# Credentials never enter arguments, output or the repository. This identity is
# independent of the installed production app and its key.
try {
  $settings=Get-Content -LiteralPath (Join-Path $private 'signing.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($settings.applicationId -cne 'cn.prts.arknightmoba.hexpreview' -or $settings.keystore -cne 'preview.jks' -or !$settings.alias -or !$settings.password) {
    throw 'Missing independent preview identity'
  }
  $env:ARK225_PREVIEW_KEY=$settings.password
  $args225=@{
    GameDir=Join-Path $root '.local/rel225/game'
    OutputRoot=Join-Path $work 'android-build'
    NodePath=$NodeBin
    PythonPath=Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
    SdkRoot=Join-Path $env:USERPROFILE 'dev/android-sdk'
    JavaHome=Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
    KeyAlias=$settings.alias
    KeystorePath=Join-Path $private 'preview.jks'
    StorePassEnv='ARK225_PREVIEW_KEY'
    KeyPassEnv='ARK225_PREVIEW_KEY'
    ExpectedSignerSHA256='727dc5c837b5ae28b72f7d544e0027cd1aca55af9a9ebf33cdd6a5aeddca8d20'
  }
  & (Join-Path $work 'android/build.ps1') -PreviewSigned @args225
  if ($LASTEXITCODE) { throw 'Isolated preview verification failed' }
} finally {
  $env:ARK225_PREVIEW_KEY=$null
  $settings=$null
}
