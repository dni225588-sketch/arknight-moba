param(
 [string]$GameDir='D:/CodexBuild/ark-moba-sync197/.local/hex207/game-b1',
 [string]$OutputRoot='D:/CodexBuild/ark-moba-sync197/.local/package206/android-build-b1'
)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5 -or $PSVersionTable.PSVersion.Minor -ne 1){throw 'Use Windows PowerShell 5.1.'}
$repo206=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$node206='D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe'
$sdk206=Join-Path $env:USERPROFILE 'dev/android-sdk'
$jdk206=Join-Path $env:USERPROFILE 'dev/jdk17/jdk-17.0.20+8'
$python206=Join-Path $env:USERPROFILE 'AppData/Local/Programs/Python/Python312/python.exe'
$native206=Join-Path $repo206 '.local/package206/native/android'
$keytool206=Join-Path $jdk206 'bin/keytool.exe'
$privateRoot206=Join-Path $env:USERPROFILE '.android/ark-moba-preview-signing'
$privateConfig206=Join-Path $privateRoot206 'signing.json'
$privateKey206=Join-Path $privateRoot206 'preview.jks'
$sign206=$null
if(Test-Path -LiteralPath $OutputRoot){throw 'Fresh Android output required; previous attempts are preserved.'}
if(Test-Path -LiteralPath $native206){& $node206 (Join-Path $PSScriptRoot 'prepare-android206-preview.cjs') --verify}else{& $node206 (Join-Path $PSScriptRoot 'prepare-android206-preview.cjs')}
if($LASTEXITCODE -ne 0){throw 'Native preview source verification failed.'}
try {
 $hasConfig206=Test-Path -LiteralPath $privateConfig206 -PathType Leaf
 $hasKey206=Test-Path -LiteralPath $privateKey206 -PathType Leaf
 if($hasConfig206 -ne $hasKey206){throw 'Incomplete existing preview signing files; preserve them for inspection.'}
 if(-not $hasConfig206){
  if(Test-Path -LiteralPath $privateRoot206){if(@(Get-ChildItem -LiteralPath $privateRoot206 -Force).Count){throw 'Nonempty preview signing directory has unknown files; nothing was overwritten.'}}else{[void][IO.Directory]::CreateDirectory($privateRoot206)}
  $sid206=[Security.Principal.WindowsIdentity]::GetCurrent().User
  $acl206=New-Object Security.AccessControl.DirectorySecurity
  $acl206.SetAccessRuleProtection($true,$false)
  $acl206.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($sid206,'FullControl','ContainerInherit,ObjectInherit','None','Allow')))
  $acl206.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule((New-Object Security.Principal.SecurityIdentifier('S-1-5-18')),'FullControl','ContainerInherit,ObjectInherit','None','Allow')))
  Set-Acl -LiteralPath $privateRoot206 -AclObject $acl206
  $random206=New-Object byte[] 36
  $rng206=[Security.Cryptography.RandomNumberGenerator]::Create()
  try{$rng206.GetBytes($random206)}finally{$rng206.Dispose()}
  $sign206=@{schema=1;purpose='Arknight MOBA independent local preview';applicationId='cn.prts.arknightmoba.hexpreview';alias='hexpreview206';password=[Convert]::ToBase64String($random206);keystore='preview.jks';createdAt=[DateTime]::UtcNow.ToString('o')}
  $stream206=[IO.File]::Open($privateConfig206,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
  try{$writer206=New-Object IO.StreamWriter($stream206,[Text.UTF8Encoding]::new($false));$writer206.Write(($sign206|ConvertTo-Json));$writer206.Flush()}finally{$stream206.Dispose()}
  $env:ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD=$sign206.password
  & $keytool206 -genkeypair -keystore $privateKey206 -alias $sign206.alias -keyalg RSA -keysize 3072 -validity 3650 -dname 'CN=Arknight MOBA Local Hex Preview' -storepass:env ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD -keypass:env ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD
  if($LASTEXITCODE -ne 0){throw 'Preview certificate generation failed; generated files were preserved.'}
 } else {
  $sign206=Get-Content -LiteralPath $privateConfig206 -Raw -Encoding UTF8 | ConvertFrom-Json
  if($sign206.schema -ne 1 -or $sign206.applicationId -ne 'cn.prts.arknightmoba.hexpreview' -or $sign206.keystore -ne 'preview.jks' -or -not$sign206.password -or -not$sign206.alias){throw 'Existing preview signing configuration does not match the independent preview identity.'}
  $env:ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD=$sign206.password
 }
 $certText206=& $keytool206 -list -v -keystore $privateKey206 -alias $sign206.alias -storepass:env ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD
 if($LASTEXITCODE -ne 0){throw 'Preview signing certificate cannot be read.'}
 $cert206=[regex]::Match(($certText206 -join "`n"),'SHA256:\s*([0-9A-Fa-f:]{95})').Groups[1].Value.Replace(':','').ToLowerInvariant()
 if($cert206 -notmatch '^[a-f0-9]{64}$' -or $cert206 -eq '23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'){throw 'A separate preview certificate is required.'}
 & (Join-Path $native206 'build.ps1') -GameDir $GameDir -OutputRoot $OutputRoot -SdkRoot $sdk206 -JavaHome $jdk206 -NodePath $node206 -PythonPath $python206 -PreviewSigned -KeystorePath $privateKey206 -KeyAlias $sign206.alias -StorePassEnv ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD -KeyPassEnv ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD -ExpectedSignerSHA256 $cert206
 if($LASTEXITCODE -ne 0){throw 'Android preview build failed.'}
 & $python206 -B (Join-Path $native206 'verify-apk.py') --output-root $OutputRoot --sdk $sdk206 --java (Join-Path $jdk206 'bin/java.exe') --expected-signer-sha256 $cert206
 if($LASTEXITCODE -ne 0){throw 'Android independent preview verification failed.'}
 Write-Output ('Independent signed preview certificate SHA256: '+$cert206)
} finally {
 $env:ARK_ANDROID_PREVIEW_KEYSTORE_PASSWORD=$null
 $sign206=$null
}
