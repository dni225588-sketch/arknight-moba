#requires -Version 7.4
# Read-only inspection of delivered binaries. A PC EXE must match its bytes in
# the distribution ZIP before its embedded resources are inspected.
param(
    [Parameter(Mandatory)][ValidateSet('pc','android')][string]$Platform,
    [Parameter(Mandatory)][string]$Artifact,
    [string]$Exe,
    [string]$Report
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
function Check($condition,[string]$message) { if (-not $condition) { throw $message } }
function Digest($stream) { [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($stream)).ToLowerInvariant() }
function FileHash($file) { (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() }
$sourceFile=Join-Path $root 'docs/releases/FX-POS-002-b2-source.json'
$inventoryFile=Join-Path $root 'docs/releases/FX-POS-002-b2-files.json'
$sourceHash=FileHash $sourceFile
$inventoryHash=FileHash $inventoryFile
Check ($sourceHash -ceq 'e76e28287b9cfefc688b081c04db07ee1c940963f57aba0dea98ee5cb56ba36b') 'Frozen source changed'
Check ($inventoryHash -ceq 'd13a23deeffd2c9597023fafc37e9017f430d718dfeac8bb7add09474d907ba5') 'Frozen inventory changed'
$meta=Get-Content -Raw -LiteralPath $sourceFile | ConvertFrom-Json -AsHashtable
$inventory=(Get-Content -Raw -LiteralPath $inventoryFile | ConvertFrom-Json -AsHashtable).files
$seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
$omitted=@()
$adaptations=@()
function VerifyStream([string]$name,$stream,[int64]$size) {
    Check ($inventory.Contains($name) -and $seen.Add($name)) "Unexpected or repeated file: $name"
    $row=$inventory[$name]
    Check ($size -eq $row.bytes) "Size mismatch: $name"
    Check ((Digest $stream) -ceq $row.sha256) "SHA256 mismatch: $name"
}
$file=Get-Item -LiteralPath $Artifact
$archive=[IO.Compression.ZipFile]::OpenRead($file.FullName)
try {
    if ($Platform -eq 'pc') {
        $launchers=@($archive.Entries | Where-Object { $_.FullName.EndsWith('.exe',[StringComparison]::OrdinalIgnoreCase) })
        Check ($launchers.Count -eq 1) 'Expected a single PC EXE in distribution ZIP'
        $distExe=$launchers[0]
        $localExe=Get-Item -LiteralPath $Exe
        $stream=$distExe.Open()
        try { $exeSha=Digest $stream } finally { $stream.Dispose() }
        Check ($localExe.Length -eq $distExe.Length -and (FileHash $localExe.FullName) -ceq $exeSha) 'PC binary is not the EXE in the delivered ZIP'
        $asm=[Reflection.Assembly]::LoadFile($localExe.FullName)
        $rootMap=@{'game.html'='moba_single.html';'core.cjs'='lan-core.cjs';'server.cjs'='lan-server.cjs';'config.json'='lan-config.json';'manifest.json'='assets-manifest.json';'editor.html'='PRTS地图编辑器.html';'editor-map.js'='editor-map.js';'editor-guide.txt'='地图工作室说明.txt'}
        foreach($entry in $rootMap.GetEnumerator()) {
            $stream=$asm.GetManifestResourceStream($entry.Key)
            try { VerifyStream $entry.Value $stream $stream.Length } finally { $stream.Dispose() }
        }
        $resources=$asm.GetManifestResourceStream('assets.zip')
        $assets=[IO.Compression.ZipArchive]::new($resources,[IO.Compression.ZipArchiveMode]::Read)
        try {
            foreach($entry in $assets.Entries) {
                $stream=$entry.Open()
                try { VerifyStream ("assets/"+$entry.FullName) $stream $entry.Length } finally { $stream.Dispose() }
            }
        } finally { $assets.Dispose(); $resources.Dispose() }
    } else {
        $omitted=@('lan-server.cjs','lan-core.cjs','lan-config.json','PRTS地图编辑器.html','地图工作室说明.txt')
        foreach($entry in $archive.Entries) {
            if (-not $entry.FullName.StartsWith('assets/game/',[StringComparison]::Ordinal) -or -not $entry.Name) { continue }
            $name=$entry.FullName.Substring('assets/game/'.Length)
            $stream=$entry.Open()
            try {
                if ($name -ceq 'assets-manifest.json') {
                    Check ($seen.Add($name)) "Repeated entry: $name"
                    $original=Join-Path $root "$($meta.game)/$name"
                    Check ((FileHash $original) -ceq $inventory[$name].sha256) 'Manifest source drift'
                    $reader=[IO.StreamReader]::new($stream)
                    try { $actual=[Text.Json.Nodes.JsonNode]::Parse($reader.ReadToEnd()) } finally { $reader.Dispose() }
                    $expected=[Text.Json.Nodes.JsonNode]::Parse([IO.File]::ReadAllText($original))
                    Check ([Text.Json.Nodes.JsonNode]::DeepEquals($actual,$expected)) 'APK manifest changed beyond serialization'
                    $adaptations+= $name
                } else { VerifyStream $name $stream $entry.Length }
            } finally { $stream.Dispose() }
        }
    }
    $missing=@($inventory.Keys | Where-Object { -not $seen.Contains($_) })
    Check ($missing.Count -eq $omitted.Count -and @($missing | Where-Object { $_ -cnotin $omitted }).Count -eq 0) "Unexpected omissions: $missing"
} finally { $archive.Dispose() }
$result=[ordered]@{
    passed=$true; preview=$true; formalRelease=$false; platform=$Platform; version=$meta.version
    sourceSHA256=$sourceHash; inventorySHA256=$inventoryHash; runtimeSHA256=$meta.runtimeSHA256
    artifact=$file.FullName; bytes=$file.Length; artifactSHA256=(FileHash $file.FullName); verifiedPackagedFiles=$seen.Count
    sourceFiles=$inventory.Count; exactByteFiles=($seen.Count-$adaptations.Count); semanticManifestCheck=$adaptations; intentionalOmissions=$omitted
    verifiedAt=[DateTime]::UtcNow.ToString('o')
}
if($Platform -eq 'pc') { $result.exeSHA256=$exeSha; $result.exeEntry=$distExe.FullName }
$json=$result | ConvertTo-Json -Depth 4
if ($Report) {
    $target=[IO.Path]::GetFullPath($Report)
    $parent=Split-Path $target
    [void][IO.Directory]::CreateDirectory($parent)
    $reportStream=[IO.File]::Open($target,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
    try { $reportStream.Write([Text.UTF8Encoding]::new($false).GetBytes($json+[Environment]::NewLine)) } finally { $reportStream.Dispose() }
}
$json
