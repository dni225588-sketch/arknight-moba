'use strict';
// REL252-03. prepare is source validation only. Native products are created
// by the standard, independently gated builders. No publication or ledger edits.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const assert=require('node:assert/strict');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');
const file=p=>path.join(root,p);
const read=p=>JSON.parse(fs.readFileSync(file(p),'utf8').replace(/^\uFEFF/,''));
const digest=p=>W.fileHash(file(p));
const ref=p=>({path:p,sha256:digest(p)});
const node22='D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe';
const shell=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const python=path.join(process.env.USERPROFILE,'AppData/Local/Programs/Python/Python312/python.exe');
const java=path.join(process.env.USERPROFILE,'dev/jdk17/jdk-17.0.20+8/bin/java.exe');
const sdk=path.join(process.env.USERPROFILE,'dev/android-sdk/build-tools/35.0.0');
const commands=['prepare','pc','android','verify-pc','verify-android'];
const pcAdapter=require('./native2520-pc.cjs');
const nativeInputs=[
  'tools/native2520.cjs','tools/rel252/test-terminal-desktop.py','tools/native2520-frame.cjs','tools/native2520-profile.cjs','tools/native2520-terminal.cjs','tools/native2520-pc.cjs','tools/native2120-entry.cjs',
  'tools/build-formal-pc.cjs','tools/verify-formal-pc.cjs','tools/verify-formal-pc-entry.cjs','tools/formal-release-profile.cjs',
  'tools/prepare-formal-android.cjs','tools/build-formal-android.ps1','tools/verify-formal-android.py','tools/native225-apk-entry.cjs',
  'tools/workflow.cjs','tools/browser-dependencies.cjs','art-source/trio209/test-battle.cjs',
  'art-source/release204/native-base203.json','art-source/release205/native-identity.cjs','docs/releases/PC-226-source.json',
  'tools/verify-packaged-equipment.cjs','art-source/pc226/adapt.cjs','art-source/pc226/Terminal.cs','art-source/pc226/Start.cs'
];
function put(p,value) {
  const output=file(p),data=JSON.stringify(value,null,2)+'\n';
  fs.mkdirSync(path.dirname(output),{recursive:true});
  if(fs.existsSync(output))assert.equal(fs.readFileSync(output,'utf8'),data,'Existing report changed: '+p);
  else fs.writeFileSync(output,data,{flag:'wx'});
}
function baseline(p) {
  const prev=read(p.previousOfficial);
  assert(prev.passed&&prev.formalRelease&&!prev.preview);
  assert.equal(prev.version,p.baseVersion);
  for(const v of Object.values(prev.platforms)){
    assert.equal(fs.statSync(v.file).size,v.bytes);
    assert.equal(W.fileHash(v.file),v.sha256);
  }
  const prior=prev.platforms.android;
  assert.equal(prior.versionCode,p.previousCode);
  assert.equal(prior.applicationId,'cn.prts.arknightmoba');
  const badge=cp.execFileSync(path.join(sdk,'aapt2.exe'),['dump','badging',prior.file],{windowsHide:true,encoding:'utf8'});
  assert(badge.includes("package: name='"+prior.applicationId+"' versionCode='"+p.previousCode+"' versionName='"+p.baseVersion+"'"));
  const identity=cp.execFileSync(java,['-jar',path.join(sdk,'lib/apksigner.jar'),'verify','--print-certs',prior.file],{windowsHide:true,encoding:'utf8'});
  const certs=[...identity.matchAll(/Signer #\d+ certificate SHA-256 digest: ([a-fA-F0-9]{64})/g)].map(m=>m[1].toLowerCase());
  assert.deepEqual(certs,[prior.signerSHA256]);
  assert.equal(prior.signerSHA256,'23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c');
  assert(p.versionCode>p.previousCode);
  const preview='docs/releases/2.1.1-preview.json';
  assert.equal(digest(preview),'12ee2da1e687e3e7b727817e13156c36f307cd8f14e57394bfac05b9cc9ea284');
  const test=read(preview).android;
  assert.notEqual(test.applicationId,prior.applicationId);assert.notEqual(test.signerSHA256,prior.signerSHA256);
  return {previous:ref(p.previousOfficial),previousVersion:prev.version,previousCode:p.previousCode,
    previousAPK:prior.sha256,previousPC:prev.platforms.pc.sha256,applicationId:prior.applicationId,
    previousSigner:prior.signerSHA256,previewId:test.applicationId};
}
function run(command) {
  assert(commands.includes(command)&&process.argv.length===3,'Use node tools/native2520.cjs '+commands.join('|'));
  const {candidate:c}=read('docs/project-state.json');
  const {profile:p}=require('./formal-release-profile.cjs').locate();
  assert.equal(p.version,'2.5.2');
  const profilePath=p.work+'/profile.json';
  const ctx=W.context(root,c);
  const runtimeSHA256=ctx.fp.runtimeSHA256;
  const report=(platform,name)=>p.reports+'/'+platform+'/'+name+'.json';
  const preflight=p.reports+'/preflight.json';
  const temp=file(p.work+'/temp');
  // Keep the native shell's temporary extraction separate from the user's cache.
  const env={...process.env,TMP:temp,TEMP:temp,ARK_NODE22:node22};
  for(const key of Object.keys(env))if(key.toLowerCase()==='path')delete env[key];
  env.PATH=path.dirname(node22)+';'+process.env.PATH;
  delete env.PSModulePath;
  const launch=(bin,args,capture=false)=>cp.execFileSync(bin,args,{cwd:root,windowsHide:true,env,
    stdio:capture?'pipe':'inherit',encoding:'utf8'});
  const node=(k,...args)=>launch(node22,[file('tools/'+k+'.cjs'),...args]);
  const checkSource=platform=>{
    const r=read(report(platform,'native-source'));
    assert.equal(r.passed,true);assert.equal(r.version,p.version);assert.equal(r.sourceSHA256,c.sourceSHA256);
    assert.equal(r.runtimeSHA256,runtimeSHA256);assert.deepEqual(r.fingerprint,ctx.fp);
    if(platform==='pc'){
      assert.equal(r.nativeVersion,p.version+'.0');
      assert.equal(r.assets,ctx.meta.assets);assert.equal(r.inventorySHA256,c.inventorySHA256);
      for(const [name,v]of Object.entries(r.files))assert.equal(digest(p.work+'/native-pc/'+name),v.nativeSHA256,name);
    }else{
      assert.equal(r.versionCode,p.versionCode);assert.equal(r.applicationId,'cn.prts.arknightmoba');
      assert(r.checks.passed&&r.checks.javaProxyTests>0&&r.checks.jsBridgeTests>0);
      const info=require(file(p.work+'/native-android/source-info.cjs')).inspect();
      assert.equal(W.sha(JSON.stringify(info,null,2)+'\n'),r.sourceSnapshotSHA256);
    }
    return r;
  };
  assert.equal(W.fileHash(node22),pcAdapter.node22SHA256);
  const inputs=Object.fromEntries(nativeInputs.map(k=>[k,digest(k)]));
  if(command==='prepare'){
    W.verifyGame(file(c.game),ctx,{full:true});
    const tested=baseline(p);
    fs.mkdirSync(temp,{recursive:true});
    put(profilePath,p);
    node('build-formal-pc','--prepare');
    node('prepare-formal-android');
    const pc=checkSource('pc'),android=checkSource('android');
    const validation=JSON.parse(launch(shell,['-NoProfile','-ExecutionPolicy','Bypass','-File',file(p.work+'/native-pc/build.ps1'),
      '-NodeExe',node22,'-GameRoot',file(c.game),'-OutputRoot',file(p.work+'/source-only-validation'),'-ValidateOnly'],true));
    assert(validation.passed&&!validation.outputCreated&&validation.mode==='validation-only'&&validation.version===p.version);
    assert.equal(validation.assets,ctx.meta.assets);
    put(preflight,{schema:1,task:'REL252-03',passed:true,version:p.version,runtimeSHA256,
      source:c.source,sourceSHA256:c.sourceSHA256,fingerprint:ctx.fp,inputs,
      sourceValidationOnly:true,builtPackages:false,physicalDeviceTested:false,
      pc:{source:ref(report('pc','native-source')),nativeVersion:pc.nativeVersion,assetIndex:pc.files['asset-sha256.txt'].nativeSHA256,
        terminal:'PC-226',nodeSHA256:pcAdapter.node22SHA256,validation},
      android:{source:ref(report('android','native-source')),versionCode:android.versionCode,checks:android.checks,
        signatureVerifiedForPreviousPackageOnly:true},...tested});
    console.log(JSON.stringify(ref(preflight)));
    return;
  }
  const platform=command.replace(/^verify-/,'');
  const gate=()=>assert.deepEqual(W.gate({root,phase:'package',platform,game:file(c.game)}).fingerprint,ctx.fp);
  gate();
  const prepared=read(preflight);
  assert.deepEqual(read(profilePath),p);
  assert.equal(prepared.passed,true);assert.equal(prepared.task,'REL252-03');
  assert.equal(prepared.version,p.version);assert.deepEqual(prepared.previous,ref(p.previousOfficial));
  assert.deepEqual(prepared.fingerprint,ctx.fp);assert.equal(prepared.sourceSHA256,c.sourceSHA256);
  assert.deepEqual(prepared.inputs,inputs);
  assert.deepEqual(prepared[platform].source,ref(report(platform,'native-source')));
  checkSource(platform);
  if(command==='pc')return node('build-formal-pc','--build');
  if(command==='android')return launch(shell,['-NoProfile','-ExecutionPolicy','Bypass','-File',file('tools/build-formal-android.ps1')]);
  const pc=platform==='pc';
  if(pc)node('verify-formal-pc');
  else{
    launch(python,['-B',file('tools/verify-formal-android.py'),'--build-dir',file(p.work+'/android-build')]);
    node('native225-apk-entry');
  }
  const proof=report(platform,pc?'proof':'apk-integrity');
  const checks=read(proof),entry=read(report(platform,pc?'normal-entry':'apk-touch-entry')),trial=read(report(platform,'trial-entry'));
  assert(checks.passed&&entry.passed&&trial.passed&&trial.developerMode?.passed);
  assert.equal(checks.version,p.version);assert.equal(checks.sourceSHA256,c.sourceSHA256);assert.deepEqual(checks.fingerprint,ctx.fp);
  assert.equal(trial.version,p.version);assert.deepEqual(trial.fingerprint,ctx.fp);
  assert.equal(entry.runtimeSHA256,runtimeSHA256);assert.equal(trial.runtimeSHA256,runtimeSHA256);
  for(const shot of trial.shots)assert.equal(digest(shot.path),shot.sha256);
  const binary=p.work+'/dist/灰烬交汇_v'+p.version+(pc?'_PC.zip':'_安卓.apk');
  const sha256=digest(binary);
  assert.equal(pc?checks.zip.sha256:checks.sha256,sha256);
  if(pc){
    assert(checks.checks.actualHost&&checks.checks.actualExeExtraction&&checks.checks.allExtractedAssetHashes&&checks.checks.dukeTrial);
    assert.deepEqual(trial.fullscreen,entry.fullscreen);
    assert.equal(checks.terminal.productVersion,p.version);
    assert.deepEqual(entry.fullscreen,{method:'Alt+Enter',events:[true],stages:['roster','deployment','battle']});
    assert.equal(checks.nativeVersion,p.version+'.0');
  }else{
    assert.equal(entry.apkSHA256,sha256);
    assert.equal(checks.signerSHA256,prepared.previousSigner);assert.equal(checks.applicationId,prepared.applicationId);
    assert.equal(checks.versionCode,p.versionCode);assert.equal(checks.previousVersionCode,p.previousCode);
    assert(checks.upgradeContinuityVerified&&checks.signatureVerified&&checks.alignmentVerified);
  }
  gate();
  const artifact={platform,path:binary,bytes:fs.statSync(file(binary)).size,sha256,proof:ref(proof)};
  put(report(platform,'artifact'),{passed:true,runtimeSHA256,fingerprint:ctx.fp,artifact});
  console.log(JSON.stringify(artifact));
}
if(require.main===module)run(process.argv[2]);

