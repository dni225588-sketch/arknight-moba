$ErrorActionPreference = 'Stop'
# Exact, audited, task-specific whitelist. Never follow links or widen this list.
$taskRepo = 'D:\CodexBuild\ark-moba-sync197'
$taskTemp = 'C:\Users\20769\AppData\Local\Temp'
$taskReport = Join-Path $taskRepo 'reports\cleanup001'
$taskCandidates = @(
 'D:\CodexBuild\ark-moba-sync197\.local\release204\package-pc-r2\intermediate\assets.zip',
 'D:\CodexBuild\ark-moba-sync197\.local\release204\package-pc-r2\release\ARK moba.exe',
 'D:\CodexBuild\ark-moba-sync197\.local\release204\package-pc-r2\灰烬交汇_v2.0.4_PC.zip',
 'C:\Users\20769\AppData\Local\Temp\ark-release204-android-20261113-r2\assets',
 'C:\Users\20769\AppData\Local\Temp\ark-release204-android-20261113-r2\build',
 'C:\Users\20769\AppData\Local\Temp\ark-release204-android-20261113-r2\outputs',
 'C:\Users\20769\AppData\Local\Temp\Arknight-MOBA-native-tests\extract-1e52e2fddd5347acbd32edc213afe305',
 'C:\Users\20769\AppData\Local\Temp\Arknight-MOBA-native-tests\host204-8242e13b2513e31a7ac5',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-aSUqiF',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-E4Ddkp',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-eZliKo',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-gm2Sqz',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-MzXt6R',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-OYRqwF',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-q14pSP',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-QMeRHv',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-ykViFO',
 'C:\Users\20769\AppData\Local\Temp\playwright_chromiumdev_profile-Zu277m'
)
$taskKeepNames = @('内置联机服务.json','测试地址.txt')
$taskDenied = @('D:\CodexArchive\Codex\.release200-stage\android','D:\CodexBuild\ark-moba-grass-soil-sample202','D:\CodexArchive\Codex\.release200-stage\pc\intermediate\assets.zip')
function TaskInside([string]$child,[string]$parent) { return $child.Equals($parent,[StringComparison]::OrdinalIgnoreCase) -or $child.StartsWith($parent.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase) }
function TaskPath([string]$p) { return [IO.Path]::GetFullPath($p) }
function TaskWalk([string]$p) {
 $item=Get-Item -LiteralPath $p -Force
 if(($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){ throw "Reparse point is protected: $p" }
 $item
 if($item.PSIsContainer){foreach($child in Get-ChildItem -LiteralPath $p -Force){TaskWalk $child.FullName}}
}
function TaskFree { @{} + @{C=(Get-PSDrive -Name C).Free;D=(Get-PSDrive -Name D).Free} }
$taskAudit=Get-Content -LiteralPath (Join-Path $taskReport 'audit-package.json') -Raw | ConvertFrom-Json
if(-not $taskAudit.passed -or $taskAudit.candidates.Count -ne 18){throw 'Audit is incomplete'}
if(Test-Path -LiteralPath (Join-Path $taskReport 'execution.json')){throw 'Preserve existing cleanup receipt; do not rerun'}
$taskProtected=@(
 (Join-Path $taskRepo 'docs\releases\2.0.4-r2-source.json'),
 (Join-Path $taskRepo 'docs\releases\2.0.4-r2-files.json'),
 (Join-Path $taskRepo 'docs\releases\2.0.4.json'),
 (Join-Path $taskRepo 'art-source\hex001\catalog.json'),
 (Join-Path $taskRepo 'art-source\hex001\user-series-proposals-20261114.json'),
 (Join-Path $taskRepo '.local\hex001\海克斯首批20项_审核稿.html'),
 (Join-Path $taskRepo '.local\release204\package-pc-r2\build-proof.json'),
 (Join-Path $taskRepo '.local\release204\package-pc-r2\game-inventory.json'),
 'C:\Users\20769\Desktop\项目\Arknight MOBA\灰烬交汇_v2.0.4\灰烬交汇_v2.0.4_PC.zip',
 'C:\Users\20769\Desktop\项目\Arknight MOBA\灰烬交汇_v2.0.4\灰烬交汇_v2.0.4_安卓.apk'
)
$taskHost=$taskCandidates[7]
foreach($name in $taskKeepNames){$taskProtected+=Join-Path $taskHost $name}
$taskProtected+=@(Get-ChildItem -LiteralPath (Join-Path $taskTemp 'ark-release204-android-20261113-r2\verification') -File -Recurse | Select-Object -ExpandProperty FullName)
$taskHashes=@($taskProtected | ForEach-Object { @{path=$_;sha256=(Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLowerInvariant()} })
$taskProcesses=@(Get-CimInstance Win32_Process | Select-Object ProcessId,ExecutablePath,CommandLine)
$taskPlan=@()
foreach($raw in $taskCandidates){
 $p=TaskPath $raw
 if(-not (TaskInside $p (Join-Path $taskRepo '.local\release204\package-pc-r2')) -and -not (TaskInside $p $taskTemp)){throw "Out of intended roots: $p"}
 if(-not (@($taskAudit.candidates | Where-Object {(TaskPath $_.path) -eq $p -and $_.eligibleNow}).Count -eq 1)){throw "Not an audited exact candidate: $p"}
 foreach($deny in $taskDenied){if((TaskInside $p $deny) -or (TaskInside $deny $p)){throw "Historically denied scope: $p"}}
 if(-not(Test-Path -LiteralPath $p)){throw "Candidate disappeared: $p"}
 foreach($proc in $taskProcesses){$exe=([string]$proc.ExecutablePath).Replace('/','\');$cmd=([string]$proc.CommandLine).Replace('/','\');if(($exe -and (TaskInside $exe $p)) -or $cmd.IndexOf($p,[StringComparison]::OrdinalIgnoreCase) -ge 0){throw "Active process $($proc.ProcessId) references $p"}}
 $all=@(TaskWalk $p)
 $selected=if($p -eq $taskHost){@($all | Where-Object {-not $_.PSIsContainer -and $_.Name -notin $taskKeepNames})}else{@($all | Where-Object {-not $_.PSIsContainer})}
 $taskPlan+=@{path=$p;kind=if((Get-Item -LiteralPath $p).PSIsContainer){'directory'}else{'file'};files=$selected.Count;bytes=($selected | Measure-Object -Property Length -Sum).Sum;preservedHostMarkers=($p -eq $taskHost);absolutePathVerified=$true;reparsePoints=0;processReferences=0}
}
$taskResult=[ordered]@{schema=1;id='CLEAN-001';passed=$false;startedAt=[DateTime]::UtcNow.ToString('o');auditSHA256=(Get-FileHash -LiteralPath (Join-Path $taskReport 'audit-package.json')).Hash.ToLowerInvariant();beforeFreeBytes=(TaskFree);plan=$taskPlan;protectedBefore=$taskHashes;removed=@();errors=@();limitations=@('Free-space deltas include concurrent OS/browser writes; exact deleted logical bytes are recorded separately.','Prior rejected paths were excluded; no user runtime/profile, source or referenced report was removed.')}
$taskResult | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $taskReport 'execution-plan.json') -Encoding utf8
try {
 foreach($row in $taskPlan){
  if($row.preservedHostMarkers){foreach($child in Get-ChildItem -LiteralPath $row.path -Force){if($child.Name -notin $taskKeepNames){Remove-Item -LiteralPath $child.FullName -Recurse -Force}}}
  else {Remove-Item -LiteralPath $row.path -Recurse -Force}
  $taskResult.removed+=@{path=$row.path;files=$row.files;bytes=$row.bytes;remainingHostMarkers=$row.preservedHostMarkers}
 }
 foreach($h in $taskHashes){if((Get-FileHash -LiteralPath $h.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $h.sha256){throw "Protected file changed: $($h.path)"}}
 foreach($row in $taskPlan){if($row.preservedHostMarkers){if(@(Get-ChildItem -LiteralPath $row.path -Force).Count -ne 2){throw 'Host still contains generated files'}}elseif(Test-Path -LiteralPath $row.path){throw "Deletion incomplete: $($row.path)"}}
 $taskResult.passed=$true
} catch { $taskResult.errors+=@{message=$_.Exception.Message}; throw }
finally {
 $taskResult.finishedAt=[DateTime]::UtcNow.ToString('o');$taskResult.afterFreeBytes=TaskFree
 $taskResult.deletedLogicalBytes=($taskResult.removed | Measure-Object -Property bytes -Sum).Sum
 $taskResult | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $taskReport 'execution.json') -Encoding utf8
 [pscustomobject]@{passed=$taskResult.passed;deletedLogicalBytes=$taskResult.deletedLogicalBytes;freeDeltaC=($taskResult.afterFreeBytes.C-$taskResult.beforeFreeBytes.C);freeDeltaD=($taskResult.afterFreeBytes.D-$taskResult.beforeFreeBytes.D);report='reports/cleanup001/execution.json'} | ConvertTo-Json -Compress
}
