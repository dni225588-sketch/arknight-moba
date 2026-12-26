# Runs the actual PC ZIP's EXE in its isolated native host-test mode. No other hosts are reused or stopped.
$ErrorActionPreference='Stop'
$repo=Split-Path -Parent $PSScriptRoot
$tag=(Get-Content -Raw -LiteralPath (Join-Path $repo 'docs/project-state.json') -Encoding utf8 | ConvertFrom-Json).candidate.tag
if($tag -notmatch '^b[0-9]+$'){throw 'Invalid candidate'}
$native=Join-Path $repo ".local/duke234-pack/$tag/native-pc-r2"
$output=Join-Path $repo ".local/duke234-pack/$tag/pc-build-r2"
$out=Join-Path $repo ("reports/duke234/$tag/package/pc-host/"+[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())
$node='D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe'
& $node (Join-Path $repo 'tools/duke234-preview-gate.cjs') | Out-Null
if ($LASTEXITCODE -ne 0){throw 'Preview source verification failed.'}
$sourceFile=Join-Path $repo "docs/releases/BOSS-234-$tag-source.json"
$source=Get-Content -Raw -LiteralPath $sourceFile -Encoding utf8 | ConvertFrom-Json
$proof=Get-Content (Join-Path $output 'build-proof-preview.json') -Raw | ConvertFrom-Json
function Digest($f){(Get-FileHash -Algorithm SHA256 -LiteralPath $f).Hash.ToLowerInvariant()}
if(!$proof.passed -or !$proof.extractionChecked -or !$proof.preview -or $source.game -ne ".local/duke234/$tag/game" -or $proof.fingerprint.inventorySHA256 -ne $source.fileInventorySHA256 -or $proof.fingerprint.runtimeSHA256 -ne $source.runtimeSHA256 -or (Digest $proof.zip.file) -ne $proof.zip.sha256){throw 'Build receipt differs.'}
if(Test-Path -LiteralPath $out){throw 'Use a fresh report directory.'}
New-Item -Type Directory -Path $out | Out-Null
$client=Join-Path $out 'zip-extracted'
[IO.Compression.ZipFile]::ExtractToDirectory($proof.zip.file,$client)
$exe=Join-Path $client (Split-Path -Leaf $proof.exe.file)
if((Get-Item -LiteralPath $exe).VersionInfo.FileVersion -ne '2.1.1.0' -or (Split-Path -Leaf $exe) -cne '灰烬交汇_v2.1.1_PC预览版.exe' -or (Digest $exe) -ne $proof.exe.sha256){throw 'ZIP client executable differs.'}
$extract=Join-Path ([IO.Path]::GetTempPath()) ('Arknight-MOBA-native-tests/host-duke234-'+[guid]::NewGuid().ToString('N'))
$env:ARK_BIND_HOST='127.0.0.1';$env:ARK_OPEN_BROWSER='0';$env:ARK_PUBLIC_MODE='0'
foreach($pair in @(@('ARK_LAN_LOG','server.log'),@('ARK_MAP_STUDIO_DIR','maps'),@('ARK_UI_SETTINGS_DIR','ui'),@('ARK_REPLAY_DIR','replays'),@('ARK_BALANCE_SETTINGS_DIR','balance'))){[Environment]::SetEnvironmentVariable($pair[0],(Join-Path $out $pair[1]),'Process')}
$p=Start-Process -FilePath $exe -ArgumentList @('--host-test',('"'+$extract+'"')) -WindowStyle Hidden -PassThru -Wait:$false
if(!$p.WaitForExit(110000)){throw 'EXE timed out.'}
if($p.ExitCode -ne 0){throw "EXE exit: $($p.ExitCode)"}
$h=Get-Content -Raw -LiteralPath (Join-Path $extract '内置联机服务.json') | ConvertFrom-Json
function Find-Owned{Get-CimInstance Win32_Process -Filter ('ProcessId='+[int]$h.pid) | Where-Object {$_.Name -eq 'node.exe' -and $_.ParentProcessId -eq $p.Id -and $_.ExecutablePath -eq (Join-Path $extract '运行环境/node.exe').Replace('/','\') -and $_.CommandLine.Contains('--managed-host')}}
$child=Find-Owned
if(!$child){throw 'Refusing to stop or use unowned host.'}
try {
 $listener=@(Get-NetTCPConnection -LocalPort $h.port -State Listen)
 if($listener.Count -ne 1 -or $listener[0].LocalAddress -ne '127.0.0.1' -or $listener[0].OwningProcess -ne $child.ProcessId){throw 'Native host must listen on loopback only.'}
 $base='http://127.0.0.1:'+$h.port
 $http=[Net.Http.HttpClient]::new();$rows=@();$routes=@('/moba_single.html',('/assets/'+$source.runtime),('/assets/'+$source.bootstrap),'/api/status','/api/capabilities')
 foreach($r in $routes){$b=$http.GetByteArrayAsync($base+$r).GetAwaiter().GetResult();$digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($b)).ToLowerInvariant();if(!$r.StartsWith('/api/')){if($digest -ne (Digest (Join-Path (Join-Path $repo $source.game) $r.TrimStart('/')))){throw "Served wrong bytes: $r"}}else{$obj=[Text.Encoding]::UTF8.GetString($b)|ConvertFrom-Json;if($r -eq '/api/status' -and ($obj.build -ne $source.build -or $obj.publicMode)){throw 'Wrong native host build.'};if($r -eq '/api/capabilities' -and $obj.capability -ne $source.capability -and $obj.requiredCapability -ne $source.capability){throw 'Wrong protocol.'}};$rows+=@{route=$r;sha256=$digest;bytes=$b.Length}}
 $http.Dispose()
 @{url=($base+'/moba_single.html');directory=$extract} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $out 'ready.json') -Encoding utf8
 & $node (Join-Path $native 'game-inventory.cjs') ('--game='+$extract) ('--verify-extracted='+(Join-Path $output 'game-inventory.json'))
 if($LASTEXITCODE -ne 0){throw 'EXE host extraction mismatched final inventory.'}
 & $node (Join-Path $repo 'tools/test-duke234-packaged-entry.cjs') $h.port $out
 if($LASTEXITCODE -ne 0){throw 'Packaged browser smoke failed.'}
 $report=[ordered]@{passed=$true;version=$source.version;sourceSHA256=(Digest $sourceFile);runtimeSHA256=$source.runtimeSHA256;fingerprint=$proof.fingerprint;preview=$true;formalRelease=$false;zip=$proof.zip;exeSHA256=(Digest $exe);testedExeFromZip=$true;nativeVersion=$proof.nativeVersion;hostProcessId=$h.pid;launcherProcessId=$p.Id;extractedDirectory=$extract;inventoryChecked=$true;assets=$proof.assets;requests=$rows}
} finally {if($child -and (Find-Owned).CreationDate -eq $child.CreationDate){Stop-Process -Id $h.pid -ErrorAction Stop}}
$report.cleanup=!(Find-Owned);if(!$report.cleanup){throw 'Owned test host did not exit.'}
$report|ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $out 'native-host.json') -Encoding utf8

