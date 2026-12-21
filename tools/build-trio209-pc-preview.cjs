'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const pc=require('../art-source/package206/pc-identity.cjs'), W=require('./workflow.cjs'), root=path.resolve(__dirname,'..');
const checked=require('./trio209-preview-gate.cjs').check(),stage=path.join(root,'.local/trio209-b2/native-pc'),out=path.join(root,'.local/trio209-b2/pc-build');
assert(checked.passed && checked.previewOnly && !checked.releaseApproval);
const source='docs/releases/TRIO-209-b2-source.json',inventory='docs/releases/TRIO-209-b2-files.json',ctx=W.context(root,{version:'2.0.9',source,inventory,sourceSHA256:checked.sourceSHA256,inventorySHA256:checked.inventorySHA256}),meta=ctx.meta;
assert.equal(checked.source,source);assert.equal(checked.inventory,inventory);
assert.deepEqual(checked.testedSourceFingerprint,ctx.fp);
assert.equal(meta.game,'.local/trio209/game-b2');assert.equal(meta.runtimeSHA256,require('../docs/releases/2.0.9-preview-source.json').runtimeSHA256);
const binding=Buffer.from(JSON.stringify({schema:1,preview:true,formalRelease:false,version:meta.version,build:meta.build,runtime:meta.runtime,bootstrap:meta.bootstrap,source,sourceSHA256:checked.sourceSHA256,inventory,inventorySHA256:checked.inventorySHA256,fingerprint:ctx.fp,files:ctx.inventory.files},null,2)+'\n'),inputs={};
function put(name,bytes){const f=path.join(stage,name);fs.mkdirSync(path.dirname(f),{recursive:true}); if(fs.existsSync(f))assert(fs.readFileSync(f).equals(Buffer.from(bytes)),f);else fs.writeFileSync(f,bytes,{flag:'wx'});}
put('preview-game-binding.json',binding);
for(const [src,entry] of Object.entries(require('../art-source/release204/native-base203.json').files)){
 if(!src.startsWith('native/pc/'))continue;const name=src.slice(10), orig=fs.readFileSync(path.join(root,src));assert.equal(W.sha(orig),entry.sha256,src);let b=pc.patchFile(name,orig,W.sha(binding));assert(pc.stripFile(name,b,orig,W.sha(binding)).equals(orig),src);
 if(['build.ps1','Launcher.cs','game-inventory.cjs','guide.txt'].includes(name)){
   assert(/^[a-z0-9-]+\.js$/.test(meta.bootstrap));
   let s=b.toString().replaceAll('2.0.6',meta.version).replaceAll('ark-moba-hex206-preview',meta.build).replaceAll('海克斯206-preview-client','预览209-client').replaceAll('protocol build hex206-preview','protocol build '+meta.build).replaceAll('hex207-bootstrap-dev\\.js',meta.bootstrap.replace('.','\\.'));
   if(name==='Launcher.cs')s=s.replaceAll('海克斯预览','预览');
   if(name==='build.ps1')s=s.replace('_海克斯预览.exe','_PC预览版.exe').replace('_PC_海克斯预览.zip','_PC预览版.zip');
   if(name==='guide.txt')s='灰烬交汇 v2.0.9 · PC预览版\r\n\r\n完整解压 ZIP，运行「灰烬交汇_v2.0.9_PC预览版.exe」。在干员编成中选择莱伊、麦哲伦或老鲤。局域网对局请使用同一版本。\r\n';b=Buffer.from(s);
 }
 put(name,b);inputs[name]={sourceSHA256:entry.sha256,sha256:W.sha(b)};
}
put('preparation.json',JSON.stringify({passed:true,version:meta.version,source,sourceSHA256:checked.sourceSHA256,fingerprint:ctx.fp,files:inputs},null,2)+'\n');
assert(!fs.existsSync(out),'Refusing to overwrite existing PC build');
cp.execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(stage,'build.ps1'),'-GameRoot',path.join(root,meta.game),'-OutputRoot',out,'-NodeExe',process.execPath,'-Preview'],{stdio:'inherit',windowsHide:true});
