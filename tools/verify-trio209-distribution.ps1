#requires -Version 7.4
param([Parameter(Mandatory)][ValidateSet('pc','android')][string]$Platform,[Parameter(Mandatory)][string]$Artifact,[string]$Exe)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$fixture=Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'verify-fxpos002-package.ps1')
# Exercise the same distribution reader against this release's immutable inventory.
[void](& node (Join-Path $PSScriptRoot 'trio209-preview-gate.cjs')); if ($LASTEXITCODE) {throw 'Candidate fingerprint invalid'}
$c=(Get-Content -Raw -LiteralPath (Join-Path $root 'docs/project-state.json') | ConvertFrom-Json).candidate
foreach($pair in @(
  ,@('$root=Split-Path $PSScriptRoot',('$root='''+$root.Replace("'","''")+''''))
  ,@('FX-POS-002-b2-source.json','TRIO-209-b2-source.json')
  ,@('FX-POS-002-b2-files.json','TRIO-209-b2-files.json')
  ,@('e76e28287b9cfefc688b081c04db07ee1c940963f57aba0dea98ee5cb56ba36b',$c.sourceSHA256)
  ,@('d13a23deeffd2c9597023fafc37e9017f430d718dfeac8bb7add09474d907ba5',$c.inventorySHA256)
)){
  if(!$fixture.Contains($pair[0])){throw 'Missing distribution verifier anchor.'}
  $fixture=$fixture.Replace($pair[0],$pair[1])
}
$report=Join-Path $root "reports/trio209/b2/package/$Platform-distribution-inventory.json"
& ([scriptblock]::Create($fixture)) -Platform $Platform -Artifact $Artifact -Exe $Exe -Report $report
