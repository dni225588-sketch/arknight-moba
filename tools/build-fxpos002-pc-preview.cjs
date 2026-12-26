'use strict';
// FX-POS-002 preview: use the established preview-native recipe, pin the full game inventory and isolate its cache from the previous 2.0.7 client.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict'),W=require('./workflow.cjs'),pc=require('../art-source/package206/pc-identity.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local/fxpos002-package/pc-build'),stage=path.join(root,'.local/fxpos002-package/native-pc'),read=f=>JSON.parse(fs.readFileSync(path.resolve(root,f),'utf8').replace(/^\uFEFF/,'')),state=read('docs/project-state.json'),c=state.candidate,ctx=W.context(root,c),meta=ctx.meta;
assert.equal(c.source,'docs/releases/FX-POS-002-b2-source.json');assert.equal(c.sourceSHA256,'e76e28287b9cfefc688b081c04db07ee1c940963f57aba0dea98ee5cb56ba36b');assert.equal(meta.runtimeSHA256,'d480a46c0248a665a5406d9a2d5b4fec0f9f7f07aafe7f6c3c972a26e5838fd5');assert(meta.preview&&!meta.formalRelease&&c.status==='frozen');assert.deepEqual(ctx.fp,c.fingerprint);W.verifyGame(path.join(root,c.game),ctx,{full:true});
for(const [f,h] of Object.entries(meta.sourceBuildInputs))assert.equal(W.fileHash(path.join(root,f)),h,f);
const approvedPreview=require('./fxpos002-preview-gate.cjs').check();assert.deepEqual(approvedPreview.testedSourceFingerprint,ctx.fp);
const binding=Buffer.from(JSON.stringify({schema:1,preview:true,formalRelease:false,version:meta.version,build:meta.build,runtime:meta.runtime,bootstrap:meta.bootstrap,source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,files:ctx.inventory.files},null,2)+'\n');
function write(n,v){const f=path.join(stage,n);fs.mkdirSync(path.dirname(f),{recursive:true});if(fs.existsSync(f))assert(fs.readFileSync(f).equals(Buffer.from(v)),f);else fs.writeFileSync(f,v,{flag:'wx'});}
write('preview-game-binding.json',binding);const inputs={};
for(const [src,entry] of Object.entries(read('art-source/release204/native-base203.json').files)){
 if(!src.startsWith('native/pc/'))continue;const name=src.slice('native/pc/'.length),orig=fs.readFileSync(path.join(root,src));assert.equal(W.sha(orig),entry.sha256);let b=pc.patchFile(name,orig,W.sha(binding));assert(pc.stripFile(name,b,orig,W.sha(binding)).equals(orig));
 if(['build.ps1','Launcher.cs','game-inventory.cjs','guide.txt'].includes(name)){
 let s=b.toString().replaceAll('2.0.6','2.0.7').replaceAll('ark-moba-hex206-preview',meta.build).replaceAll('海克斯206-preview-client','普攻修复207-FX2-client').replaceAll('海克斯预览','普攻特效修复预览').replaceAll('海克斯206','普攻修复207').replaceAll('hex207-bootstrap-dev\\.js',meta.bootstrap.replace('.','\\.'));
 if(name==='guide.txt')s='灰烬交汇 2.0.7 · 普攻特效修复预览版（未正式发布）\r\n\r\n请完整解压 ZIP，双击同目录 EXE，在编成页选择干员进入快速演习。\r\n本包修复塔露拉强化普攻刀光、远程干员的弹体起点，以及追踪替换箭矢的朝向。\r\n使用独立的修复预览缓存，可与旧预览共存。本次没有更新云服务器。\r\n';b=Buffer.from(s);}
 write(name,b);inputs[name]={sha256:W.sha(b),sourceSHA256:entry.sha256};}
write('preparation.json',JSON.stringify({source:c.source,sourceSHA256:c.sourceSHA256,fp:ctx.fp,files:inputs},null,2)+'\n');assert(!fs.existsSync(out),'Existing PC build; refuse to replace');const shell=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');cp.execFileSync(shell,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(stage,'build.ps1'),'-GameRoot',path.join(root,c.game),'-OutputRoot',out,'-NodeExe',process.execPath,'-Preview'],{stdio:'inherit',windowsHide:true});

