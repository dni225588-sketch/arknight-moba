'use strict';
// Isolated 2.0.4 native identity adapter. Original 2.0.3 native inputs remain
// immutable; the generated copy retains every package gate and verification.
const assert=require('node:assert/strict');
const IDENTITY_FILES=new Set([
 'pc/Launcher.cs','pc/game-inventory.cjs','pc/test-source.cjs','pc/build.ps1','pc/guide.txt',
 'android/build.ps1','android/test.cjs','android/app/src/main/AndroidManifest.xml',
 'android/app/src/main/assets/shell/index.html',
 'android/app/src/main/java/cn/prts/arknightmoba/MainActivity.java',
 'android/app/src/main/java/cn/prts/arknightmoba/CloudProxy199.java'
]);
function replace(text,from,to){assert(text.includes(from),'Native adapter anchor missing: '+from);return text.split(from).join(to);}
const OLD_WORKFLOW="    $workflow=Join-Path $sourceRoot '..\\..\\tools\\workflow.cjs'";
const NEW_WORKFLOW="    # The generated native source is isolated; locate the real workflow root.\r\n    $workflowParent=[IO.DirectoryInfo]::new($sourceRoot)\r\n    while($workflowParent -and -not ((Test-Path -LiteralPath (Join-Path $workflowParent.FullName 'package.json')) -and (Test-Path -LiteralPath (Join-Path $workflowParent.FullName 'game') -PathType Container))) { $workflowParent=$workflowParent.Parent }\r\n    if(-not $workflowParent) { throw 'Cannot locate the repository workflow from isolated native source.' }\r\n    $workflow=Join-Path $workflowParent.FullName 'tools\\workflow.cjs'";
const OLD_REJECTIONS="['2.0.2','ark-moba-release-202']]";
const NEW_REJECTIONS="['2.0.2','ark-moba-release-202'],['2.0.3','ark-moba-release-203']]";
function patchFile(name,bytes){
 if(!IDENTITY_FILES.has(name))return Buffer.from(bytes);
 let text=bytes.toString('utf8');
 text=replace(text,'2.0.3','2.0.4');
 if(text.includes('2000300'))text=replace(text,'2000300','2000400');
 if(text.includes('release-203'))text=replace(text,'release-203','release-204');
 if(text.includes('内置云联机203-client'))text=replace(text,'内置云联机203-client','内置云联机204-client');
 if(name==='pc/game-inventory.cjs')text=replace(text,'protocol build 203','protocol build 204');
 if(name==='pc/test-source.cjs'){
  text=replace(text,'build 203 fixture','build 204 fixture');
  text=replace(text,OLD_REJECTIONS,NEW_REJECTIONS);
 }
 if(name==='pc/build.ps1')text=replace(text,OLD_WORKFLOW,NEW_WORKFLOW);
 return Buffer.from(text);
}
function stripFile(name,bytes){
 if(!IDENTITY_FILES.has(name))return Buffer.from(bytes);
 let text=bytes.toString('utf8');
 if(name==='pc/build.ps1')text=replace(text,NEW_WORKFLOW,OLD_WORKFLOW);
 if(name==='pc/test-source.cjs'){
  text=replace(text,NEW_REJECTIONS,OLD_REJECTIONS);
  text=replace(text,'build 204 fixture','build 203 fixture');
 }
 if(name==='pc/game-inventory.cjs')text=replace(text,'protocol build 204','protocol build 203');
 if(text.includes('内置云联机204-client'))text=replace(text,'内置云联机204-client','内置云联机203-client');
 if(text.includes('release-204'))text=replace(text,'release-204','release-203');
 if(text.includes('2000400'))text=replace(text,'2000400','2000300');
 text=replace(text,'2.0.4','2.0.3');
 return Buffer.from(text);
}
module.exports={IDENTITY_FILES,patchFile,stripFile};
