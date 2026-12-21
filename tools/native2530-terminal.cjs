'use strict';
// Confirm native UI and cache behavior separately from the browser flow.
// The executable creates a private cache for this test, never the player's.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const W=require('./workflow.cjs'),P=require('./build-formal-pc.cjs');
const {m,c,ctx}=P.active();
assert.equal(P.version,'2.5.3');
const b=P.read(path.join(P.reportDir,'build.json'));
assert(b.passed&&b.extractionChecked&&!b.preview&&b.workflowGate==='package');
assert.equal(b.sourceSHA256,c.sourceSHA256);assert.deepEqual(b.fingerprint,ctx.fp);
const exe=b.exe.file;
assert.equal(path.basename(exe),P.exeName);
assert.equal(path.dirname(path.dirname(exe)),b.physicalBuildDirectory);
assert.equal(W.fileHash(exe),b.exe.sha256);
assert.equal(W.fileHash(path.join(P.dist,P.zipName)),b.zip.sha256);
const staging=path.join(P.local,'temp');
const root=path.join(staging,'Arknight-MOBA-native-tests');
fs.mkdirSync(root,{recursive:true});
assert.equal(fs.realpathSync.native(root).toLowerCase(),root.toLowerCase());
const run=fs.mkdtempSync(path.join(root,'terminal253-'));
const output=path.join(P.reportDir,'terminal-validated');
fs.mkdirSync(output,{recursive:true});
function execute(kind,name){
  const dest=path.join(run,name);
  cp.execFileSync(exe,['--'+kind,dest],{env:{...process.env,TEMP:staging,TMP:staging},windowsHide:true,timeout:180000,stdio:'inherit'});
  return dest;
}
const refs=[];
function preserve(dir,name){
  const dest=path.join(output,name);
  fs.copyFileSync(path.join(dir,name),dest,fs.constants.COPYFILE_EXCL);
  refs.push({path:path.relative(P.root,dest).split(path.sep).join('/'),sha256:W.fileHash(dest)});
}
const splash=execute('splash-test','splash');
assert(fs.readFileSync(path.join(splash,'render.txt'),'utf8').includes('PASS: 100%, 150%, 200%, error, retry and reset.'));
preserve(splash,'render.txt');
for(const scale of [100,150,200]){
  for(const view of ['files','ready','error']){
    const file=view+'-'+scale+'.png';
    const bytes=fs.readFileSync(path.join(splash,file));
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
    assert.equal(bytes.readUInt32BE(16),528*scale/100);
    // Terminal.cs raises its height to S(251) on failure. C# Math.Round ties to even.
    const h=view==='error'?{100:251,150:376,200:502}[scale]:178*scale/100;
    assert.equal(bytes.readUInt32BE(20),h);
    preserve(splash,file);
  }
}
const cache=execute('cache-audit226','cache');
const records=P.read(path.join(cache,'cache.json'));
assert.equal(records.length,3);
for(const [i,r] of records.entries()){
  assert.equal(r.pass,i);assert.equal(r.files,m.assets);assert.equal(r.completed,m.assets);
  assert.equal(r.repaired,i===2);
}
assert.equal(W.fileHash(exe),b.exe.sha256);
preserve(cache,'cache.json');
const result={passed:true,task:'REL253-04',version:m.version,runtimeSHA256:m.runtimeSHA256,sourceSHA256:c.sourceSHA256,
  fingerprint:ctx.fp,exeSHA256:b.exe.sha256,zipSHA256:b.zip.sha256,testSHA256:W.fileHash(__filename),
  nativeLayoutScales:[100,150,200],testedRetryAndReset:true,isolatedCachePasses:records,files:refs};
fs.writeFileSync(path.join(output,'tests.json'),P.asJson(result),{flag:'wx'});
console.log(JSON.stringify({passed:true,exeSHA256:b.exe.sha256,cacheTests:records.length,layoutImages:refs.length-2}));
