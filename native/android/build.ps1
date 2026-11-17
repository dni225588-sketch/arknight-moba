param(
 [string]$GameDir,
 [string]$OutputRoot,
 [string]$SdkRoot = $(if($env:ANDROID_SDK_ROOT){$env:ANDROID_SDK_ROOT}else{$env:ANDROID_HOME}),
 [string]$JavaHome = $env:JAVA_HOME,
 [string]$BuildToolsVersion = '35.0.0', [int]$ApiLevel = 35,
 [string]$NodePath = 'node', [string]$PythonPath = 'python',
 [switch]$Unsigned, [switch]$Release,
 [string]$KeystorePath, [string]$KeyAlias,
 [string]$StorePassEnv = 'ARK_ANDROID_KEYSTORE_PASSWORD',
 [string]$KeyPassEnv = 'ARK_ANDROID_KEY_PASSWORD',
 [string]$ExpectedSignerSHA256
)
$ErrorActionPreference='Stop'
# Keep the proven .NET Framework ZipArchive path; do not silently switch to PS7.
if($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5 -or $PSVersionTable.PSVersion.Minor -ne 1){throw 'Use Windows PowerShell 5.1 for APK ZIP assembly.'}
$scriptBytes=[IO.File]::ReadAllBytes($PSCommandPath)
if($scriptBytes.Length -lt 3 -or $scriptBytes[0] -ne 239 -or $scriptBytes[1] -ne 187 -or $scriptBytes[2] -ne 191){throw 'build.ps1 must retain its UTF-8 BOM for Windows PowerShell 5.1.'}
if($Unsigned -and $Release){throw 'Choose unsigned or release signing, not both.'}
if(-not $SdkRoot -or -not $JavaHome){throw 'Set ANDROID_SDK_ROOT (or ANDROID_HOME) and JAVA_HOME, or pass -SdkRoot/-JavaHome.'}
if($ApiLevel -lt 26){throw 'Android API level must be at least 26.'}
$sourceRoot=[IO.Path]::GetFullPath($PSScriptRoot)
$repository=$null;$candidate=[IO.DirectoryInfo]::new($sourceRoot)
while($candidate){if((Test-Path -LiteralPath (Join-Path $candidate.FullName 'package.json')) -and (Test-Path -LiteralPath (Join-Path $candidate.FullName 'game') -PathType Container)){$repository=$candidate.FullName;break};$candidate=$candidate.Parent}
if(-not$repository){$repository=[IO.Path]::GetFullPath((Join-Path $sourceRoot $(if((Split-Path -Leaf (Split-Path -Parent $sourceRoot)) -eq 'native'){'..\..'}else{'..'})))}
if(-not$GameDir){$GameDir=Join-Path $repository 'game'}
if(-not$OutputRoot){$OutputRoot=Join-Path $repository 'dist\android'}
$gameRoot=[IO.Path]::GetFullPath($GameDir)
$output=[IO.Path]::GetFullPath($OutputRoot)
# Signed APKs are formal packages. Gate before staging, signing or compilation.
if($Release){
 $gateText=& $NodePath (Join-Path $repository 'tools\workflow.cjs') gate --phase=package ('--game='+$gameRoot) --platform=android
 if($LASTEXITCODE -ne 0){throw 'Formal Android package workflow gate failed.'}
 $packageApproval=($gateText -join "`n") | ConvertFrom-Json
 $manifestSource=Join-Path $sourceRoot 'app\src\main\AndroidManifest.xml'
 [xml]$nativeManifest=[IO.File]::ReadAllText($manifestSource)
 $nativeVersion=$nativeManifest.manifest.GetAttribute('versionName','http://schemas.android.com/apk/res/android')
 $nativeVersionCode=$nativeManifest.manifest.GetAttribute('versionCode','http://schemas.android.com/apk/res/android')
 if($packageApproval.version -ne $nativeVersion -or $nativeVersion -ne '2.0.3' -or $nativeVersionCode -ne '2000300'){throw 'Approved candidate version differs from this versioned Android manifest/app source.'}
 $appSource=[IO.File]::ReadAllText((Join-Path $sourceRoot 'app\src\main\java\cn\prts\arknightmoba\MainActivity.java'))
 $proxySource=[IO.File]::ReadAllText((Join-Path $sourceRoot 'app\src\main\java\cn\prts\arknightmoba\CloudProxy199.java'))
 $shellSource=[IO.File]::ReadAllText((Join-Path $sourceRoot 'app\src\main\assets\shell\index.html'))
 if(-not $appSource.Contains(('v'+$nativeVersion+' ·')) -or -not $proxySource.Contains(('ArknightMOBA-Android/'+$nativeVersion+'"')) -or -not $shellSource.Contains(('MOBILE TERMINAL · v'+$nativeVersion))){throw 'Android app/shell release labels differ from its manifest.'}
 $entryText=[IO.File]::ReadAllText((Join-Path $gameRoot 'moba_single.html'))
 $runtimeFile=[regex]::Match($entryText,'data-runtime-05\s*=\s*["'']assets/([^"'']+)["'']').Groups[1].Value
 if($runtimeFile -notmatch '^runtime-05-[a-f0-9]+\.js$'){throw 'Android entry has no approved runtime identity.'}
 $runtimeSHA256=(Get-FileHash -LiteralPath (Join-Path $gameRoot ('assets\'+$runtimeFile)) -Algorithm SHA256).Hash.ToLowerInvariant()
 if($runtimeSHA256 -ne $packageApproval.runtimeSHA256){throw 'Android game runtime differs from the approved candidate.'}
}
# Default/unsigned SDK builds are explicitly previews, never release artifacts.
$previewBuild=-not [bool]$Release
foreach($protected in @($sourceRoot,$gameRoot)){
 if($output -eq $protected -or $output.StartsWith($protected+'\',[StringComparison]::OrdinalIgnoreCase) -or $protected.StartsWith($output+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Output must be separate from Android and game sources.'}
}
if(Test-Path -LiteralPath $output){throw 'Fresh OutputRoot required. Choose a new directory; this build never deletes or overwrites an earlier build.'}
$tools=Join-Path $SdkRoot ('build-tools\'+$BuildToolsVersion)
$platform=Join-Path $SdkRoot ('platforms\android-'+$ApiLevel+'\android.jar')
$javac=Join-Path $JavaHome 'bin\javac.exe';$java=Join-Path $JavaHome 'bin\java.exe';$jar=Join-Path $JavaHome 'bin\jar.exe'
foreach($required in @($platform,$javac,$java,$jar,(Join-Path $tools 'aapt2.exe'),(Join-Path $tools 'zipalign.exe'),(Join-Path $tools 'lib\d8.jar'))){if(-not(Test-Path -LiteralPath $required)){throw "Missing tool: $required"}}
if($Release){
 if(-not $KeystorePath -or -not $KeyAlias){throw 'Release requires -KeystorePath and -KeyAlias. Signing files stay outside the repository.'}
 $keystore=[IO.Path]::GetFullPath($KeystorePath)
 if($keystore -eq $repository -or $keystore.StartsWith($repository+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Release keystore must be outside the repository.'}
 if(-not(Test-Path -LiteralPath $keystore -PathType Leaf)){throw 'Release keystore is missing.'}
 foreach($name in @($StorePassEnv,$KeyPassEnv)){if($name -notmatch '^[A-Za-z_][A-Za-z0-9_]*$'){throw 'Invalid password environment variable name.'}}
 if(-not[Environment]::GetEnvironmentVariable($StorePassEnv)){throw 'Set the keystore password in the named environment variable; do not pass a password on the command line.'}
 if(-not[Environment]::GetEnvironmentVariable($KeyPassEnv)){$KeyPassEnv=$StorePassEnv}
 if($ExpectedSignerSHA256 -and $ExpectedSignerSHA256 -notmatch '^[a-fA-F0-9]{64}$'){throw 'ExpectedSignerSHA256 must be a public SHA256 certificate digest.'}
}
function Invoke-AndroidTool([string]$Executable,[string[]]$Arguments){& $Executable @Arguments;if($LASTEXITCODE -ne 0){throw "Android tool failed with exit code $LASTEXITCODE"}}
# Resolve physical parents as well, so a junction cannot place output inside source.
Invoke-AndroidTool $NodePath @('-e','require(process.argv[1]).outputPath(process.argv[2],process.argv[3]);',(Join-Path $sourceRoot 'paths.cjs'),$output,$gameRoot)
New-Item -ItemType Directory -Path $output | Out-Null
$build=Join-Path $output 'build';$verification=Join-Path $output 'verification';$assets=Join-Path $output 'assets'
New-Item -ItemType Directory -Path $build,$verification,(Join-Path $output 'outputs'),(Join-Path $build 'generated'),(Join-Path $build 'classes'),(Join-Path $build 'dex') | Out-Null
$oldTemp=$env:TEMP;$oldTmp=$env:TMP;$temp=Join-Path $output 'cache';New-Item -ItemType Directory -Path $temp | Out-Null
try{
 $env:TEMP=$temp;$env:TMP=$temp
 Invoke-AndroidTool $NodePath @((Join-Path $sourceRoot 'generate-audio197.cjs'),'--verify')
 Invoke-AndroidTool $NodePath @((Join-Path $sourceRoot 'source-info.cjs'),'--output',(Join-Path $verification 'source.json'))
 Invoke-AndroidTool $NodePath @((Join-Path $sourceRoot 'test.cjs'),'--java-home',$JavaHome,'--output-root',(Join-Path $verification 'native-tests'))
 Invoke-AndroidTool $NodePath @((Join-Path $sourceRoot 'prepare-assets.cjs'),'--game',$gameRoot,'--output-root',$output)
 Copy-Item -LiteralPath (Join-Path $sourceRoot 'app\src\main\assets\shell') -Destination $assets -Recurse
 $manifestSource=Join-Path $sourceRoot 'app\src\main\AndroidManifest.xml';[xml]$manifest=Get-Content -LiteralPath $manifestSource -Raw
 $androidNamespace='http://schemas.android.com/apk/res/android'
 $version=$manifest.manifest.GetAttribute('versionName',$androidNamespace);$versionCode=[int]$manifest.manifest.GetAttribute('versionCode',$androidNamespace)
 if($version -notmatch '^[0-9A-Za-z._-]+$' -or $versionCode -le 0){throw 'Invalid package version metadata.'}
 $manifestText=[IO.File]::ReadAllText($manifestSource)
 if(-not$manifestText.Contains('android:debuggable="false"')){throw 'Source manifest must be non-debuggable.'}
 $manifestBuild=Join-Path $build 'AndroidManifest.xml';[IO.File]::WriteAllText($manifestBuild,$manifestText,[Text.UTF8Encoding]::new($false))
 $resources=Join-Path $build 'resources.zip';$raw=Join-Path $build 'raw.apk'
 Invoke-AndroidTool (Join-Path $tools 'aapt2.exe') @('compile','--dir',(Join-Path $sourceRoot 'app\src\main\res'),'-o',$resources)
 Invoke-AndroidTool (Join-Path $tools 'aapt2.exe') @('link','-o',$raw,'-I',$platform,'--manifest',$manifestBuild,'--java',(Join-Path $build 'generated'),'-A',$assets,'-R',$resources,'--min-sdk-version','26','--target-sdk-version',"$ApiLevel",'--version-code',"$versionCode",'--version-name',$version,'--auto-add-overlay')
 $sources=@(Get-ChildItem -LiteralPath (Join-Path $sourceRoot 'app\src\main\java'),(Join-Path $build 'generated') -Filter '*.java' -Recurse | ForEach-Object{$_.FullName})
 Invoke-AndroidTool $javac (@('-encoding','UTF-8','-source','8','-target','8','-classpath',$platform,'-d',(Join-Path $build 'classes'))+$sources)
 $classes=Join-Path $build 'classes.jar';Invoke-AndroidTool $jar @('cf',$classes,'-C',(Join-Path $build 'classes'),'.')
 Invoke-AndroidTool $java @('-cp',(Join-Path $tools 'lib\d8.jar'),'com.android.tools.r8.D8','--lib',$platform,'--min-api','26','--output',(Join-Path $build 'dex'),$classes)
 Add-Type -AssemblyName System.IO.Compression;Add-Type -AssemblyName System.IO.Compression.FileSystem
 $zip=[IO.Compression.ZipFile]::Open($raw,[IO.Compression.ZipArchiveMode]::Update)
 try{foreach($dex in(Get-ChildItem -LiteralPath (Join-Path $build 'dex') -Filter '*.dex')){[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$dex.FullName,$dex.Name,[IO.Compression.CompressionLevel]::Optimal)|Out-Null}}finally{$zip.Dispose()}
 $normalized=Join-Path $build 'normalized.apk';$aligned=Join-Path $build 'aligned.apk'
 Invoke-AndroidTool $PythonPath @((Join-Path $sourceRoot 'normalize-apk.py'),'--build-root',$build,'--input',$raw,'--output',$normalized)
 Invoke-AndroidTool (Join-Path $tools 'zipalign.exe') @('-p','4',$normalized,$aligned)
 $mode=if($Release){'release'}else{'unsigned'};$artifactKind=if($Release){'release'}else{'preview-unsigned'};$apk=Join-Path $output ('outputs\Arknight-MOBA-v'+$version+'-android-'+$artifactKind+'.apk')
 if($Release){
  Invoke-AndroidTool $java @('-jar',(Join-Path $tools 'lib\apksigner.jar'),'sign','--ks',$keystore,'--ks-key-alias',$KeyAlias,'--ks-pass',('env:'+$StorePassEnv),'--key-pass',('env:'+$KeyPassEnv),'--out',$apk,$aligned)
  Invoke-AndroidTool $java @('-jar',(Join-Path $tools 'lib\apksigner.jar'),'verify','--verbose','--print-certs',$apk)
 }else{Copy-Item -LiteralPath $aligned -Destination $apk}
 Invoke-AndroidTool (Join-Path $tools 'zipalign.exe') @('-c','4',$apk)
 Invoke-AndroidTool $NodePath @((Join-Path $sourceRoot 'prepare-assets.cjs'),'--verify','--game',$gameRoot,'--output-root',$output)
 $afterSource=Join-Path $verification 'source-after.json';Invoke-AndroidTool $NodePath @((Join-Path $sourceRoot 'source-info.cjs'),'--output',$afterSource)
 if((Get-FileHash -LiteralPath (Join-Path $verification 'source.json')).Hash -ne (Get-FileHash -LiteralPath $afterSource).Hash){throw 'Android source changed while building.'}
 if($Release){
  $finalGateText=& $NodePath (Join-Path $repository 'tools\workflow.cjs') gate --phase=package ('--game='+$gameRoot) --platform=android
  if($LASTEXITCODE -ne 0){throw 'Android approved source failed the final read-only workflow check.'}
  $finalApproval=($finalGateText -join "`n") | ConvertFrom-Json
  if(($finalApproval.fingerprint | ConvertTo-Json -Compress) -ne ($packageApproval.fingerprint | ConvertTo-Json -Compress) -or $finalApproval.version -ne $packageApproval.version){throw 'Android approved source identity changed during compilation.'}
 }
 @{version=$version;versionCode=$versionCode;mode=$mode;preview=$previewBuild;packageKind=$(if($previewBuild){'preview'}else{'release'});workflowGate=$(if($Release){'package'}else{'preview-not-release'});workflowFingerprint=$(if($Release){$packageApproval.fingerprint}else{$null});apk=$apk;bytes=(Get-Item -LiteralPath $apk).Length;sha256=(Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToLowerInvariant();sourceRoot=$sourceRoot;game=$gameRoot;apiLevel=$ApiLevel;buildToolsVersion=$BuildToolsVersion;buildHost='Windows PowerShell 5.1';buildCLR=[Environment]::Version.ToString();sourceSnapshotSHA256=(Get-FileHash -LiteralPath (Join-Path $verification 'source.json') -Algorithm SHA256).Hash.ToLowerInvariant();assetSnapshotSHA256=(Get-FileHash -LiteralPath (Join-Path $verification 'asset-snapshot.json') -Algorithm SHA256).Hash.ToLowerInvariant();actualAndroidDeviceTested=$false}|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $verification 'build.json') -Encoding UTF8
 $verifyArgs=@((Join-Path $sourceRoot 'verify-apk.py'),'--output-root',$output,'--sdk',$SdkRoot,'--java',$java)
 if($ExpectedSignerSHA256){$verifyArgs+=@('--expected-signer-sha256',$ExpectedSignerSHA256)}
 Invoke-AndroidTool $PythonPath $verifyArgs
 Write-Output "APK ready ($artifactKind): $apk"
}finally{$env:TEMP=$oldTemp;$env:TMP=$oldTmp}
