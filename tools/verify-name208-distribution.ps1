#requires -Version 7.4
param([Parameter(Mandatory)][ValidateSet('pc','android')][string]$Platform,[Parameter(Mandatory)][string]$Artifact,[string]$Exe)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$fixture=Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'verify-fxpos002-package.ps1')
# Exercise the same distribution reader against this release's immutable inventory.
foreach($pair in @(
  ,@('$root=Split-Path $PSScriptRoot',('$root='''+$root.Replace("'","''")+''''))
  ,@('FX-POS-002-b2-source.json','2.0.8-preview-source.json')
  ,@('FX-POS-002-b2-files.json','2.0.8-preview-files.json')
  ,@('e76e28287b9cfefc688b081c04db07ee1c940963f57aba0dea98ee5cb56ba36b','98bd887f092596e7164c937823d8d0a22f3d59848c93593ec640e1e42e292636')
  ,@('d13a23deeffd2c9597023fafc37e9017f430d718dfeac8bb7add09474d907ba5','b423d7932472b5f388cc2e9fdf173925ac5a482278f79405b24774458cb611ac')
)){
  if(!$fixture.Contains($pair[0])){throw 'Missing distribution verifier anchor.'}
  $fixture=$fixture.Replace($pair[0],$pair[1])
}
$report=Join-Path $root "reports/name208/package/$Platform-distribution-inventory.json"
& ([scriptblock]::Create($fixture)) -Platform $Platform -Artifact $Artifact -Exe $Exe -Report $report
