'use strict';
// PC-226-02: exercise the signed-off source's actual Windows UI and hash cache
// without touching a player's cache, browser profile, or existing session.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const W=require('./workflow.cjs'), P=require('./build-pc226.cjs');
const {ctx}=P.active();
const build=P.read(path.join(P.reportDir,'build.json'));
const tmp=path.resolve(P.local,'temp'),nativeRoot=path.join(tmp,'Arknight-MOBA-native-tests');
fs.mkdirSync(nativeRoot,{recursive:true});
assert.equal(fs.realpathSync.native(nativeRoot).toLowerCase(),nativeRoot.toLowerCase());
const base=fs.mkdtempSync(path.join(nativeRoot,'qa-')),exe=build.exe.file;
assert.equal(W.fileHash(exe),build.exe.sha256);assert.deepEqual(ctx.fp,build.fingerprint);
function run(command,leaf){
 const target=path.join(base,leaf);
 execFileSync(exe,[command,target],{windowsHide:true,stdio:'pipe',timeout:180000,env:{...process.env,TEMP:tmp,TMP:tmp}});
 return target;
}
const render=run('--splash-test','frames');
assert(fs.readFileSync(path.join(render,'render.txt'),'utf8').startsWith('PASS'));
const files=[];
for(const f of fs.readdirSync(render).filter(s=>s.endsWith('.png'))){
 const bytes=fs.readFileSync(path.join(render,f)),file=path.join(P.reportDir,f);
 assert.equal(W.sha(bytes),W.fileHash(path.join(P.reportDir,'preview-'+f)),f+' differs between preview and executable');
 fs.copyFileSync(path.join(render,f),file);files.push({file:f,sha256:W.sha(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
}
assert.equal(files.length,9);
const drives=P.read(run('--cache-test','drive.json'));
assert(drives.passed&&drives.tests===8);
const cache=run('--cache-audit226','content'),passes=P.read(path.join(cache,'cache.json'));
assert.deepEqual(passes.map(x=>x.pass),[0,1,2]);
assert(passes.every(x=>x.files===ctx.meta.assets&&x.completed===x.files));assert.equal(passes[2].repaired,true);
for(const [name,entry] of Object.entries(ctx.inventory.files)){
 const f=path.join(cache,'data',name);
 assert.equal(fs.statSync(f).size,entry.bytes,name);
 assert.equal(W.fileHash(f),entry.sha256,name);
}
const result={schema:1,task:'PC-226',passed:true,exeSHA256:build.exe.sha256,zipSHA256:build.zip.sha256,runtimeSHA256:ctx.fp.runtimeSHA256,
 fingerprint:ctx.fp,files,passes,driveCases:drives.tests,verifiedGameFiles:Object.keys(ctx.inventory.files).length,device:'Windows',isolated:true};
fs.writeFileSync(path.join(P.reportDir,'shell.json'),P.asJson(result));
console.log('Verified controls, file counts and repair',passes);

