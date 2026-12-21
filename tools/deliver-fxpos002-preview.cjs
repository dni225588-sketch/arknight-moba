'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),gate=require('./fxpos002-preview-gate.cjs').check();
const read=p=>JSON.parse(fs.readFileSync(path.resolve(root,p),'utf8')),ref=p=>({path:p,sha256:W.fileHash(path.resolve(root,p))});
function put(file,bytes){const b=Buffer.from(bytes);if(fs.existsSync(file))assert(fs.readFileSync(file).equals(b),'Existing delivery differs: '+file);else fs.writeFileSync(file,b,{flag:'wx'});}
const dir='reports/fx-pos-002/package/',stateFile=path.join(root,'docs/project-state.json'),state=read(stateFile);
const files=[],evidence={},documents={}, rows={};
for(const [key,file] of Object.entries({pc:'pc-distribution-inventory.json',android:'android-distribution-inventory.json',host:'pc-host/native-host.json',battle:'pc-battle.json',apk:'android-proof.json'})){
  const r=rows[key]=read(dir+file); assert(r.passed && r.runtimeSHA256===gate.testedSourceFingerprint.runtimeSHA256);
  evidence[key]=ref(dir+file);
}
for(const os of ['pc','android']){
  const r=rows[os];assert.equal(r.sourceSHA256,gate.sourceSHA256);assert.equal(r.inventorySHA256,gate.inventorySHA256);
  assert.equal(r.sourceFiles,gate.files); assert.equal(r.verifiedPackagedFiles+r.intentionalOmissions.length,gate.files);
  assert.equal(fs.statSync(r.artifact).size,r.bytes); assert.equal(W.fileHash(r.artifact),r.artifactSHA256);
  files.push({platform:os,file:r.artifact,bytes:r.bytes,sha256:r.artifactSHA256});
}
assert(rows.host.testedExeFromZip && rows.host.cleanup);assert.equal(rows.host.zip.sha256,files[0].sha256);
assert(rows.apk.verification.signatureVerified && rows.apk.verification.zipAligned && rows.apk.verification.packagedAssetsVerified);
assert.equal(rows.apk.artifact.sha256,files[1].sha256);assert.equal(rows.apk.versionCode,2000701);
assert.equal(ref(rows.battle.screenshot.path).sha256,rows.battle.screenshot.sha256);
const desktop=path.dirname(files[0].file);assert.equal(path.dirname(files[1].file),desktop);
const readme='docs/releases/2.0.7-fx1-preview.md';
for(const [name,src] of Object.entries({'更新与使用说明.md':readme,'2.0.7-fx1-source.json':gate.source,'2.0.7-fx1-files.json':gate.inventory})){
  const dest=path.join(desktop,name);put(dest,fs.readFileSync(path.join(root,src)));documents[name]=ref(src);
}
put(path.join(desktop,'SHA256SUMS.txt'),[...files.map(x=>[x.sha256,path.basename(x.file)]),...Object.entries(documents).map(([n,f])=>[f.sha256,n])].map(x=>x.join('  ')).join('\r\n')+'\r\n');
const receipt='docs/releases/2.0.7-fx1-preview.json',r={schema:1,id:'FX-POS-002-PKG',version:gate.version,preview:true,formalRelease:false,passed:true,releaseApproval:false,directory:desktop,source:ref(gate.source),inventory:ref(gate.inventory),testedSourceFingerprint:gate.testedSourceFingerprint,files,evidence,documents,gameAcceptance:gate.acceptance,remainingFormalCases:gate.unverified,android:{applicationId:rows.apk.applicationId,nativeVersion:rows.apk.nativeVersion,versionCode:rows.apk.versionCode,signerSHA256:rows.apk.signerSHA256,actualAndroidDeviceTested:rows.apk.actualAndroidDeviceTested},cloudDeployed:false,githubPushed:false};
const buf=JSON.stringify(r,null,2)+'\n';put(path.join(root,receipt),buf);put(path.join(desktop,'交付回执.json'),buf);
state.candidate.previewDelivery=receipt;state.candidate.previewArtifacts=files;
state.latestPreviewDelivery={version:r.version,preview:true,receipt,receiptSHA256:ref(receipt).sha256,directory:desktop,source:r.source,testedSourceFingerprint:r.testedSourceFingerprint,platforms:['pc','android'],androidApplicationId:r.android.applicationId,cloudDeployed:false};
state.task.status='complete';state.task.stage='preview_delivered';Object.assign(state.task.packageRequest,{status:'complete',receipt,receiptSHA256:ref(receipt).sha256});
state.nextAction=state.task.nextAction='已交付 Windows 与安卓普攻修复预览包；转正式发布前须另核对正式基线并完成尚未验收的项目。';state.updatedAt=new Date().toISOString();
fs.writeFileSync(stateFile,JSON.stringify(state,null,2)+'\n');assert(W.check(root).passed);console.log(desktop);
