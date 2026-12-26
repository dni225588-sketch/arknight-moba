'use strict';
// Isolated, reversible Android 2.0.6 preview adapter. Formal sources stay immutable.
const assert=require('node:assert/strict');
const APP='cn.prts.arknightmoba.hexpreview',VERSION='2.0.6-preview',CODE=2000600;
const NL='\n';
const PRECHECK=[
 '# A signed preview has a separate application namespace and separate signing key.',
 '# This integrity check never returns a formal release approval.',
 '$previewCheck=$null',
 'if($PreviewSigned){',
 " $previewCheckText=& $NodePath (Join-Path $repository 'tools\\preview-package206-check.cjs')",
 " if($LASTEXITCODE -ne 0){throw 'Pinned preview source check failed.'}",
 ' $previewCheck=($previewCheckText -join "`n") | ConvertFrom-Json',
 " if(-not $previewCheck.passed -or -not $previewCheck.previewOnly -or $previewCheck.releaseApproval){throw 'Invalid preview-only source result.'}",
 " if($gameRoot -ne [IO.Path]::GetFullPath((Join-Path $repository $previewCheck.game))){throw 'Preview requires the pinned frozen game directory.'}",
 " [xml]$previewManifest=[IO.File]::ReadAllText((Join-Path $sourceRoot 'app\\src\\main\\AndroidManifest.xml'))",
 " if($previewManifest.manifest.package -ne '"+APP+"'){throw 'Signed preview must use the independent preview application ID.'}",
 '}',
 ''
].join(NL);
const AFTERCHECK=[
 ' if($PreviewSigned){',
 "  $previewFinalText=& $NodePath (Join-Path $repository 'tools\\preview-package206-check.cjs')",
 "  if($LASTEXITCODE -ne 0){throw 'Pinned preview source changed during compilation.'}",
 '  $previewFinal=($previewFinalText -join "`n") | ConvertFrom-Json',
 "  if(($previewFinal.testedSourceFingerprint | ConvertTo-Json -Compress) -ne ($previewCheck.testedSourceFingerprint | ConvertTo-Json -Compress) -or $previewFinal.sourceSHA256 -ne $previewCheck.sourceSHA256){throw 'Preview identity changed during compilation.'}",
 "  $previewCheck | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath (Join-Path $verification 'preview-source-before.json') -Encoding UTF8",
 "  $previewFinal | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath (Join-Path $verification 'preview-source-after.json') -Encoding UTF8",
 ' }',
 ''
].join(NL);
function edits(name){
 const result=[];
 if(/\.(?:ps1|cjs|java|xml|html|md)$/.test(name))result.push(['2.0.5',VERSION],['2000500',String(CODE)]);
 if(name==='app/src/main/AndroidManifest.xml')result.push(['package="cn.prts.arknightmoba"','package="'+APP+'"'],['@mipmap/ic_launcher','@mipmap/ic_launcher_preview']);
 if(name==='app/src/main/res/values/strings.xml')result.push(['>灰烬交汇<','>灰烬交汇·海克斯预览<']);
 if(name==='app/src/main/assets/shell/index.html')result.push(['<h1>灰烬交汇</h1>','<h1>灰烬交汇 · 预览</h1>'],['<b>v'+VERSION+' 内置云联机</b>','<b>v'+VERSION+' 海克斯预览</b>'],['直接进入大厅 · 创建与加入房间<br>延迟观战 · 离线资源随包携带','离线海克斯与局域网预览<br>独立安装 · 云端仍为正式旧版']);
 if(name==='build.ps1')result.push(
  ['[switch]$Unsigned, [switch]$Release,','[switch]$Unsigned, [switch]$Release, [switch]$PreviewSigned,'],
  ["if($Unsigned -and $Release){throw 'Choose unsigned or release signing, not both.'}","if(([int][bool]$Unsigned+[int][bool]$Release+[int][bool]$PreviewSigned) -gt 1){throw 'Unsigned, PreviewSigned and Release are mutually exclusive.'}"],
  ['# Signed APKs are formal packages. Gate before staging, signing or compilation.',PRECHECK+'# Signed APKs are formal packages. Gate before staging, signing or compilation.'],
  [" $nativeVersionCode=$nativeManifest.manifest.GetAttribute('versionCode','http://schemas.android.com/apk/res/android')"," $nativeVersionCode=$nativeManifest.manifest.GetAttribute('versionCode','http://schemas.android.com/apk/res/android')"+NL+" if($nativeVersion.EndsWith('-preview')){throw 'Independent preview source cannot be published through the Release branch.'}"],
  ["if($Release){\n if(-not $KeystorePath", "if($Release -or $PreviewSigned){\n if(-not $KeystorePath"],
  ["$mode=if($Release){'release'}else{'unsigned'};$artifactKind=if($Release){'release'}else{'preview-unsigned'};", "$mode=if($Release){'release'}elseif($PreviewSigned){'preview-signed'}else{'unsigned'};$artifactKind=if($Release){'release'}elseif($PreviewSigned){'preview-signed'}else{'preview-unsigned'};"],
  [" if($Release){\n  Invoke-AndroidTool $java @('-jar'", " if($Release -or $PreviewSigned){\n  Invoke-AndroidTool $java @('-jar'"],
  [' @{version=$version;',AFTERCHECK+' @{version=$version;'],
  ['workflowFingerprint=$(if($Release){$packageApproval.fingerprint}else{$null});apk=',"workflowFingerprint=$(if($Release){$packageApproval.fingerprint}else{$null});testedSourceFingerprint=$(if($PreviewSigned){$previewCheck.testedSourceFingerprint}else{$null});releaseApproval=$false;applicationId='"+APP+"';upgradeOfFormal=$false;apk="]
 );
 if(name==='test.cjs')result.push(
  ["'Signed Android gate must precede stage and SDK compilation'","'Formal Android gate must precede stage and SDK compilation'"],
  ["const output=outputPath(","assert(manifest.includes('package=\""+APP+"\"')&&manifest.includes('android:name=\"cn.prts.arknightmoba.MainActivity\"')&&manifest.includes('@mipmap/ic_launcher_preview'),'Separate preview manifest and original fully qualified activity');assert(buildSource.includes('PreviewSigned and Release are mutually exclusive')&&buildSource.includes('preview-package206-check.cjs')&&buildSource.includes(\"elseif($PreviewSigned){'preview-signed'}\")&&buildSource.includes(\"if($nativeVersion.EndsWith('-preview'))\"),'Explicit preview signing contract and preserved formal rejection');\nconst output=outputPath("]
 );
 if(name==='verify-apk.py')result.push(
  ["assert build.get('workflowFingerprint') is None,'Preview must not claim approved release identity'", "assert build.get('workflowFingerprint') is None,'Preview must not claim approved release identity'\n  assert build.get('releaseApproval') is False,'Preview must not claim release approval'\n  if build['mode']=='preview-signed':\n   tested=build.get('testedSourceFingerprint');keys=('runtimeSHA256','coreSHA256','configSHA256','manifestSHA256','inventorySHA256','mapSHA256','solidsSHA256','capability')\n   assert isinstance(tested,dict) and set(tested)==set(keys),'Signed preview requires the full tested source fingerprint'\n   for key in keys[:-1]:assert re.fullmatch(r'[a-f0-9]{64}',tested[key]),key\n   for key,name in {'runtimeSHA256':'assets/'+snapshot['runtime'],'coreSHA256':'lan-core.cjs','configSHA256':'lan-config.json','manifestSHA256':'assets-manifest.json'}.items():assert snapshot['sourceFiles'].get(name)==tested[key],key"],
  ["assert build['mode'] in ('unsigned','release')", "assert build['mode'] in ('unsigned','release','preview-signed')"],
  ["assert build.get('preview') is (build['mode']=='unsigned')", "assert build.get('preview') is (build['mode']!='release')"],
  ["if build['preview']:assert '-preview-unsigned.apk' in build['apk'],'Preview filename must not resemble a release'", "if build['mode']=='unsigned':assert '-preview-unsigned.apk' in build['apk'],'Preview filename must not resemble a release'\nif build['mode']=='preview-signed':assert '-preview-signed.apk' in build['apk'] and build.get('applicationId')=='"+APP+"' and build.get('upgradeOfFormal') is False,'Signed preview identity required'"],
  ["assert \"package: name='cn.prts.arknightmoba'\" in badging", "expected_app='cn.prts.arknightmoba' if build['mode']=='release' else '"+APP+"';assert (\"package: name='\"+expected_app+\"'\") in badging"],
  ["if build['mode']=='release':\n signer=", "if build['mode'] in ('release','preview-signed'):\n signer="],
  [" if a.previous_apk:\n  previous=", " if build['mode']=='preview-signed':assert not a.previous_apk,'Independent preview is not an upgrade of the formal application'\n if a.previous_apk:\n  previous="],
  ["'runtimeSHA256':fingerprint['runtimeSHA256'] if fingerprint else None", "'runtimeSHA256':fingerprint['runtimeSHA256'] if fingerprint else (build.get('testedSourceFingerprint') or {}).get('runtimeSHA256'),'testedSourceFingerprint':build.get('testedSourceFingerprint'),'applicationId':expected_app,'formalRelease':build['mode']=='release','upgradeOfFormal':False if build['preview'] else None"],
  ["'signatureVerified':build['mode']=='release'", "'signatureVerified':build['mode'] in ('release','preview-signed')"],
  ["'actualAndroidDeviceTested':False,'limitation':", "'actualAndroidDeviceTested':False,'sourceGameFiles':len(snapshot['sourceFiles']),'excludedWindowsExecutables':snapshot['excludedWindowsExecutables'],'editorOfflineStub':snapshot['editorOfflineStub'],'limitation':"]
 );
 return result;
}
function apply(name,bytes,reverse=false){let text=bytes.toString('utf8');const changes=edits(name);if(!changes.length)return Buffer.from(bytes);for(const[from,to]of (reverse?[...changes].reverse():changes)){const a=reverse?to:from,b=reverse?from:to;if(!text.includes(a)){if(from==='2.0.5'||from==='2000500')continue;throw Error('Android206 missing anchor '+name+': '+a.slice(0,100));}text=text.split(a).join(b);}return Buffer.from(text);}
const ICON=`<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
<path android:fillColor="#e8e8e2" android:pathData="M0,0H108V108H0Z"/>
<path android:fillColor="#303630" android:pathData="M18,14H78L94,30V94H30L14,78V18Z"/>
<path android:fillColor="#d42d78" android:pathData="M14,14H54V23H14ZM73,85H94V94H73Z"/>
<path android:fillColor="#f4f5eb" android:fillType="evenOdd" android:pathData="M36,33H59C72,33 79,40 79,51C79,63 72,70 59,70H48V84H36ZM48,44V59H59C64,59 67,56 67,51C67,47 64,44 59,44Z"/>
</vector>
`;
module.exports={APP,VERSION,CODE,ICON,patchFile:(n,b)=>apply(n,b),stripFile:(n,b)=>apply(n,b,true)};
