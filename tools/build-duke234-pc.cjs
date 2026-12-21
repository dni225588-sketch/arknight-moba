'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const pc=require('../art-source/package206/pc-identity.cjs'), W=require('./workflow.cjs'), root=path.resolve(__dirname,'..');
const checked=require('./duke234-preview-gate.cjs').check();
const dest=path.join(root,'.local/duke234-pack',checked.tag),stage=path.join(dest,'native-pc-r2'),out=path.join(dest,'pc-build-r2');
const {source,inventory}=checked,ctx=W.context(root,checked),meta=ctx.meta,adapt=require('../art-source/pc226/adapt.cjs');
assert(checked.passed&&checked.previewOnly&&!checked.releaseApproval);
assert.deepEqual(checked.testedSourceFingerprint,ctx.fp);
const binding=Buffer.from(JSON.stringify({schema:1,preview:true,formalRelease:false,version:meta.version,build:meta.build,runtime:meta.runtime,bootstrap:meta.bootstrap,source,sourceSHA256:checked.sourceSHA256,inventory,inventorySHA256:checked.inventorySHA256,fingerprint:ctx.fp,files:ctx.inventory.files},null,2)+'\n'),inputs={};
function put(name,bytes){const f=path.join(stage,name);fs.mkdirSync(path.dirname(f),{recursive:true}); if(fs.existsSync(f))assert(fs.readFileSync(f).equals(Buffer.from(bytes)),f);else fs.writeFileSync(f,bytes,{flag:'wx'});}
put('preview-game-binding.json',binding);
const assets=Object.entries(ctx.inventory.files).filter(([k])=>k.startsWith('assets/'));
assert.equal(assets.length,meta.assets);
put('asset-sha256.txt',assets.map(([k,x])=>x.sha256+' '+k.slice(7)+'\n').join(''));
for(const [src,entry] of Object.entries(require('../art-source/release204/native-base203.json').files)){
 if(!src.startsWith('native/pc/'))continue;const name=src.slice(10), orig=fs.readFileSync(path.join(root,src));assert.equal(W.sha(orig),entry.sha256,src);let b=pc.patchFile(name,orig,W.sha(binding));assert(pc.stripFile(name,b,orig,W.sha(binding)).equals(orig),src);
 if(['build.ps1','Launcher.cs','game-inventory.cjs','guide.txt'].includes(name)){
   assert(/^[a-z0-9-]+\.js$/.test(meta.bootstrap));
   let s=b.toString().replaceAll('2.0.6',meta.version).replaceAll('ark-moba-hex206-preview',meta.build).replaceAll('海克斯206-preview-client','大君211-preview-client').replaceAll('protocol build hex206-preview','protocol build '+meta.build).replaceAll('hex207-bootstrap-dev\\.js',meta.bootstrap.replace('.','\\.'));
   if(name==='Launcher.cs')s=s.replaceAll('海克斯预览','预览');
   if(name==='build.ps1')s=s.replace('_海克斯预览.exe','_PC预览版.exe').replace('_PC_海克斯预览.zip','_PC预览版.zip');
   if(name==='guide.txt')s='灰烬交汇 v2.1.1 · PC预览版\r\n\r\n完整解压 ZIP，运行「灰烬交汇_v2.1.1_PC预览版.exe」。从干员编队进入血魔大君的试炼，获胜后解锁大君。局域网对局请使用同一版本。\r\n';b=Buffer.from(s);
 }
 if(name==='Launcher.cs')b=Buffer.from(adapt.launcher(b).toString().replaceAll('2.1.0+pc.1','2.1.1-preview').replaceAll('P R T S    /    2.1.0','P R T S    /    2.1.1  PREVIEW').replaceAll('AshCrossroads210PcStartup','AshCrossroads211PreviewStartup'));
 if(name==='build.ps1'){
  const p=b.toString().replaceAll('launcher-art\\splash-cover.png','asset-sha256.txt').replaceAll("'splash.png'=","'asset-sha256.txt'=");
  assert(p.includes("'asset-sha256.txt'="));b=Buffer.from(p);
 }
 if(name==='Launcher.cs')assert(!b.toString().includes('2.1.0')&&b.toString().includes('2.1.1  PREVIEW'));
 put(name,b);inputs[name]={sourceSHA256:entry.sha256,sha256:W.sha(b)};
}
put('preparation.json',JSON.stringify({passed:true,version:meta.version,source,sourceSHA256:checked.sourceSHA256,fingerprint:ctx.fp,files:inputs},null,2)+'\n');
assert(!fs.existsSync(out),'Refusing to overwrite existing PC build');
assert.equal(W.fileHash(process.execPath),'33b1bc1a8aca11fd5a4f2699e51019c63c0af30cf437701d07af69be7706771b','Run using portable Node 22.14');
cp.execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(stage,'build.ps1'),'-GameRoot',path.join(root,meta.game),'-OutputRoot',out,'-NodeExe',process.execPath,'-Preview'],{stdio:'inherit',windowsHide:true});
