[CmdletBinding()]
param(
    [string]$GameRoot=(Join-Path $PSScriptRoot '..\..\game'),
    [string]$OutputRoot=(Join-Path $PSScriptRoot '..\..\dist\pc'),
    [string]$NodeExe='',
    [switch]$ValidateOnly,
    [switch]$SkipExtractionCheck
)
# Keep this script UTF-8 with BOM for Windows PowerShell 5.1.
if($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.ToString() -notlike '5.1.*') { throw 'Use Windows PowerShell 5.1 (powershell.exe).' }
$ErrorActionPreference='Stop'
$env:PSModulePath=Join-Path $PSHOME 'Modules'
Import-Module Microsoft.PowerShell.Management,Microsoft.PowerShell.Utility -Force -ErrorAction Stop

function File-Hash([string]$File) { return (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() }
function Is-Within([string]$Child,[string]$Parent) {
    $prefix=$Parent.TrimEnd([IO.Path]::DirectorySeparatorChar,[IO.Path]::AltDirectorySeparatorChar)+[IO.Path]::DirectorySeparatorChar
    return $Child.Equals($Parent,[StringComparison]::OrdinalIgnoreCase) -or $Child.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)
}
function Resolve-Planned-Directory([string]$Target) {
    # A checkout may itself be a junction. Compare physical paths rather than
    # rejecting the user's explicitly selected checkout or output drive.
    $value=& $script:ResolvedNode --preserve-symlinks --preserve-symlinks-main (Join-Path $PSScriptRoot 'game-inventory.cjs') ('--resolve-path='+$Target)
    if($LASTEXITCODE -ne 0) { throw 'Cannot resolve the selected source/output directory safely.' }
    return ($value | ConvertFrom-Json)
}
function Run-Node([string[]]$Arguments) {
    & $script:ResolvedNode --preserve-symlinks --preserve-symlinks-main @Arguments
    if($LASTEXITCODE -ne 0) { throw 'Native build game validation failed.' }
}
function Run-Hidden([string]$Exe,[string[]]$Arguments) {
    $process=Start-Process -FilePath $Exe -ArgumentList $Arguments -WindowStyle Hidden -Wait -PassThru
    if($process.ExitCode -ne 0) { throw ('Native validation failed with exit code '+$process.ExitCode) }
}
function Stream-Hash([IO.Stream]$Stream) {
    $algorithm=[Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($algorithm.ComputeHash($Stream))).Replace('-','').ToLowerInvariant() }
    finally { $algorithm.Dispose() }
}

$GameRoot=[IO.Path]::GetFullPath($GameRoot)
$OutputRoot=[IO.Path]::GetFullPath($OutputRoot)
$sourceRoot=[IO.Path]::GetFullPath($PSScriptRoot)
if(-not (Test-Path -LiteralPath $GameRoot -PathType Container)) { throw 'GameRoot must contain the repository game directory.' }
if(Test-Path -LiteralPath $OutputRoot) { throw 'OutputRoot already exists. Select a fresh output directory; this build never deletes or overwrites a previous build.' }
if([string]::IsNullOrWhiteSpace($NodeExe)) { $NodeExe=(Get-Command node.exe -ErrorAction Stop).Source }
$script:ResolvedNode=(Get-Item -LiteralPath $NodeExe -ErrorAction Stop).FullName
$nodeVersion=(& $script:ResolvedNode --version).Trim()
if($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v22\.') { throw 'A Windows Node.js 22 executable is required.' }
$physicalGame=Resolve-Planned-Directory $GameRoot
$physicalSource=Resolve-Planned-Directory $sourceRoot
$physicalOutput=Resolve-Planned-Directory $OutputRoot
if((Is-Within $physicalOutput $physicalGame) -or (Is-Within $physicalOutput $physicalSource) -or (Is-Within $physicalSource $physicalOutput) -or (Is-Within $physicalGame $physicalOutput)) { throw 'OutputRoot must be separate from game and native sources, including directory aliases.' }
$compiler=Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if(-not (Test-Path -LiteralPath $compiler)) { $compiler=Join-Path $env:SystemRoot 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if(-not (Test-Path -LiteralPath $compiler)) { throw '.NET Framework C# compiler is missing.' }
$sourceFiles=@('Launcher.cs','launcher-art\splash-cover.png','host.cmd','guide.txt','game-inventory.cjs','build.ps1')
$sourceHashes=[ordered]@{}
foreach($name in $sourceFiles) { $sourceHashes[$name]=File-Hash (Join-Path $sourceRoot $name) }
New-Item -ItemType Directory -Path $OutputRoot | Out-Null
$inventoryPath=Join-Path $OutputRoot 'game-inventory.json'
$inventoryTool=Join-Path $sourceRoot 'game-inventory.cjs'
Run-Node @($inventoryTool,('--game='+$GameRoot),('--out='+$inventoryPath))
$inventory=Get-Content -LiteralPath $inventoryPath -Raw -Encoding UTF8 | ConvertFrom-Json
if($ValidateOnly) {
    [ordered]@{passed=$true;mode='validation-only';version=$inventory.version;assets=$inventory.assets.Count;nodeVersion=$nodeVersion;sourceHashes=$sourceHashes} | ConvertTo-Json -Depth 4
    return
}

$intermediate=Join-Path $OutputRoot 'intermediate'
$release=Join-Path $OutputRoot 'release'
New-Item -ItemType Directory -Path $intermediate,$release | Out-Null
$assetZip=Join-Path $intermediate 'assets.zip'
Add-Type -AssemblyName System.IO.Compression,System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::Open($assetZip,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach($entry in $inventory.assets) {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $GameRoot ('assets\'+$entry.name)),$entry.name,[IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally { $archive.Dispose() }
$resources=[ordered]@{
    'game.html'=(Join-Path $GameRoot 'moba_single.html'); 'server.cjs'=(Join-Path $GameRoot 'lan-server.cjs')
    'core.cjs'=(Join-Path $GameRoot 'lan-core.cjs'); 'config.json'=(Join-Path $GameRoot 'lan-config.json')
    'manifest.json'=(Join-Path $GameRoot 'assets-manifest.json'); 'node.bin'=$script:ResolvedNode
    'host.cmd'=(Join-Path $sourceRoot 'host.cmd'); 'guide.txt'=(Join-Path $sourceRoot 'guide.txt')
    'splash.png'=(Join-Path $sourceRoot 'launcher-art\splash-cover.png')
    'editor.html'=(Join-Path $GameRoot 'PRTS地图编辑器.html'); 'editor-map.js'=(Join-Path $GameRoot 'editor-map.js')
    'editor-guide.txt'=(Join-Path $GameRoot '地图工作室说明.txt'); 'assets.zip'=$assetZip
}
$resourceHashes=[ordered]@{}
foreach($name in $resources.Keys) { $resourceHashes[$name]=File-Hash $resources[$name] }
$exe=Join-Path $release 'ARK moba.exe'
$compilerArgs=@('/nologo','/codepage:65001','/target:winexe','/optimize+','/reference:System.Web.Extensions.dll','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.IO.Compression.dll','/reference:System.IO.Compression.FileSystem.dll',('/out:'+$exe))
foreach($name in $resources.Keys) { $compilerArgs+='/resource:'+$resources[$name]+','+$name }
$compilerArgs+=(Join-Path $sourceRoot 'Launcher.cs')
& $compiler @compilerArgs
if($LASTEXITCODE -ne 0) { throw 'Native C# compilation failed.' }
if((Get-Item -LiteralPath $exe).VersionInfo.FileVersion -ne '1.9.9.1') { throw 'Unexpected native file version.' }
$assembly=[Reflection.Assembly]::LoadFile($exe)
foreach($name in $resources.Keys) {
    $stream=$assembly.GetManifestResourceStream($name)
    if($null -eq $stream) { throw ('Missing native resource: '+$name) }
    try { if((Stream-Hash $stream) -ne $resourceHashes[$name]) { throw ('Embedded resource differs from input: '+$name) } }
    finally { $stream.Dispose() }
}
Run-Hidden $exe @('--check')
$extractPath=$null
if(-not $SkipExtractionCheck) {
    $extractPath=Join-Path ([IO.Path]::GetTempPath()) ('Arknight-MOBA-native-tests\extract-'+[Guid]::NewGuid().ToString('N'))
    Run-Hidden $exe @('--extract-test',('"'+$extractPath+'"'))
    Run-Node @($inventoryTool,('--game='+$extractPath),('--verify-extracted='+$inventoryPath))
}
Run-Node @($inventoryTool,('--game='+$GameRoot),('--verify='+$inventoryPath))
foreach($name in $sourceFiles) { if((File-Hash (Join-Path $sourceRoot $name)) -ne $sourceHashes[$name]) { throw ('Native source changed during compilation: '+$name) } }
foreach($name in $resources.Keys) { if((File-Hash $resources[$name]) -ne $resourceHashes[$name]) { throw ('Native input changed during compilation: '+$name) } }
Copy-Item -LiteralPath (Join-Path $sourceRoot 'guide.txt') -Destination (Join-Path $release '使用说明.txt')
$zipPath=Join-Path $OutputRoot '灰烬交汇_v1.9.9_内置云联机版_PC.zip'
$archive=[IO.Compression.ZipFile]::Open($zipPath,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach($name in @('ARK moba.exe','使用说明.txt')) { [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $release $name),$name,[IO.Compression.CompressionLevel]::Optimal) | Out-Null }
} finally { $archive.Dispose() }
$archive=[IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    if($archive.Entries.Count -ne 2) { throw 'Unexpected distribution entries.' }
    foreach($entry in $archive.Entries) { $stream=$entry.Open();try { if((Stream-Hash $stream) -ne (File-Hash (Join-Path $release $entry.FullName))) { throw 'Distribution ZIP integrity failed.' } }finally { $stream.Dispose() } }
} finally { $archive.Dispose() }
$result=[ordered]@{
    passed=$true; version=$inventory.version; nativeVersion='1.9.9.1'; build=$inventory.build
    assets=$inventory.assets.Count; manifestSHA256=(File-Hash (Join-Path $GameRoot 'assets-manifest.json'))
    sourceHashes=$sourceHashes; embeddedResources=$resourceHashes; bundledNodeVersion=$nodeVersion
    extractionChecked=(-not $SkipExtractionCheck); extractedDirectory=$extractPath
    hostStarted=$false; cloudRequests=$false
    exe=[ordered]@{file=$exe;bytes=(Get-Item -LiteralPath $exe).Length;sha256=(File-Hash $exe)}
    zip=[ordered]@{file=$zipPath;bytes=(Get-Item -LiteralPath $zipPath).Length;sha256=(File-Hash $zipPath)}
}
$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $OutputRoot 'build-proof.json') -Encoding UTF8
$result | ConvertTo-Json -Depth 6
