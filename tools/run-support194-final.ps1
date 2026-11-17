param(
    [Parameter(Mandatory = $true)][string]$Game,
    [Parameter(Mandatory = $true)][ValidatePattern('^[a-f0-9]{64}$')][string]$ExpectedSha,
    [Parameter(Mandatory = $true)][string]$Verification,
    [int]$Port = 8971
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$nodeExe = 'D:/CodexBuild/node22-portable/node-v22.23.4-win-x64/node.exe'
if (-not (Test-Path -LiteralPath $nodeExe)) { throw 'Verified portable Node22 is required.' }
function Invoke-Capture194([string]$Tool, [string]$Folder, [string[]]$Extra) {
    $out = Join-Path $Verification $Folder
    $reportFile = Join-Path $out 'report.json'
    if (Test-Path -LiteralPath $reportFile) { throw "Existing capture must be preserved: $reportFile" }
    $parameters = @('--max-old-space-size=4096', (Join-Path $repo $Tool), "--game=$Game", "--expected-sha=$ExpectedSha", "--port=$Port", "--out=$out") + $Extra
    & $nodeExe @parameters
    if ($LASTEXITCODE -ne 0) { throw "Capture failed ($LASTEXITCODE): $Tool $Folder" }
    $report = Get-Content -LiteralPath $reportFile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($report.captureComplete -ne $true -or $report.runtimeSHA256 -ne $ExpectedSha) { throw "Incomplete or wrong-runtime capture: $reportFile" }
    if ($report.candidate -eq $true -or $report.sourceUnchanged -eq $false) { throw "Candidate or modified source cannot be final evidence: $reportFile" }
}
Push-Location -LiteralPath $repo
try {
    Invoke-Capture194 'tools/audit-support-ordinary194-browser.cjs' 'supportVfxNormalPC' @('--device=pc', '--nearl-q-charge')
    Invoke-Capture194 'tools/audit-support-ordinary194-browser.cjs' 'supportVfxNormalMobile' @('--device=mobile', '--nearl-q-charge')
    Invoke-Capture194 'tools/audit-support-special194-browser.cjs' 'supportVfxSpecialPC' @('--device=pc')
    Invoke-Capture194 'tools/audit-support-special194-browser.cjs' 'supportVfxSpecialMobile' @('--device=mobile')
    Invoke-Capture194 'tools/audit-summoners194-browser.cjs' 'summonerIconsGPU' @()
} finally {
    Pop-Location
}
