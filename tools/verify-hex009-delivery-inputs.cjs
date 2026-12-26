'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const integrity = require('./preview-package207-check.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.resolve(root,p),'utf8').replace(/^\uFEFF/,''));
const hash = p => W.fileHash(path.resolve(root,p));
const relative = p => path.relative(root,path.resolve(root,p)).replaceAll('\\','/');
const evidence = p => ({path:p,sha256:hash(p)});
const check = integrity.check();
const fp = check.testedSourceFingerprint;
const pack = '.local/package207/';
const reports = 'reports/package207/';
function artifact(file) {
  const p = relative(file);
  assert(p.startsWith(pack));
  return {path:p,bytes:fs.statSync(path.join(root,p)).size,sha256:hash(p)};
}
function save(name, result) {
  const text = JSON.stringify(result,null,2)+'\n';
  const dest = path.join(root,reports,name);
  if (fs.existsSync(dest)) assert.equal(fs.readFileSync(dest,'utf8'),text,'Existing proof differs');
  else fs.writeFileSync(dest,text,{flag:'wx'});
}
const common = {schema:1,version:check.version,preview:true,formalRelease:false,releaseApproval:false,
  testedSourceFingerprint:fp,runtimeSHA256:fp.runtimeSHA256,source:evidence(check.source),inventory:evidence(check.inventory)};
const pcPath = pack+'pc-build-b1/build-proof-preview.json';
const hostPath = reports+'pc-host-b1/native-host.json';
const pc = read(pcPath), host = read(hostPath);
assert(pc.passed && host.passed && pc.extractionChecked && host.actualHostExtraction.allExtractedAssetHashes);
assert(host.cleanup.passed && host.cleanup.portClosed && host.cleanup.remainingOwnedProcesses === 0);
assert.deepEqual(pc.fingerprint,fp);
assert.deepEqual(host.fingerprint,fp);
assert.equal(host.actualPEFileVersion,'2.0.7.0');
const meta = read(check.source);
const served = host.requests.find(row => row.path === '/assets/'+meta.runtime);
assert(served.matchesFinalSource && served.sha256===fp.runtimeSHA256);
assert.equal(host.listener.LocalAddress,'127.0.0.1');
const zip = artifact(pc.zip.file), exe = artifact(pc.exe.file);
assert.equal(zip.sha256,pc.zip.sha256); assert.equal(exe.sha256,pc.exe.sha256);
for (const [resource,key] of [['core.cjs','coreSHA256'],['config.json','configSHA256'],['manifest.json','manifestSHA256']]) {
  assert.equal(pc.embeddedResources[resource],fp[key],resource);
}
save('pc-proof.json',{...common,passed:true,platform:'pc',artifact:zip,exe,nativeVersion:host.actualPEFileVersion,
  verification:{fullExtraction:true,gameFiles:check.files,assets:pc.assets,hostStarted:true,
    httpRuntimeSHA256:served.sha256,zipIntegrity:true,ownedProcessesStopped:true},
  evidence:[pcPath,hostPath,pack+'native/pc/preparation.json'].map(evidence)});

const detailsPath = reports+'android-package-details.json';
const android = read(detailsPath);
assert(android.passed && android.dexNamespaceVerified && android.launcherActivityVerified);
assert(android.verification.signatureVerified && android.verification.zipAligned && android.verification.packagedAssetsVerified);
assert.deepEqual(android.testedSourceFingerprint,fp);
assert.equal(android.sourceGameFiles,check.files);
assert.equal(android.versionCode,2000700);
assert.equal(android.signerSHA256,read('docs/releases/2.0.6-preview.json').platforms.android.signerSHA256);
const apk = artifact(android.artifact.path); assert.equal(apk.sha256,android.artifact.sha256);
save('android-proof.json',{...common,passed:true,platform:'android',artifact:apk,nativeVersion:android.nativeVersion,
  applicationId:android.applicationId,versionCode:android.versionCode,signerSHA256:android.signerSHA256,upgradeOfFormal:false,
  actualAndroidDeviceTested:false,packagedGameFiles:android.packagedGameFiles,verifiedUnchanged:android.originalByteFilesVerified,
  platformAdaptations:android.platformAdaptations,omittedRootFiles:android.omittedRootFiles,
  verification:android.verification,evidence:[detailsPath,pack+'android-build-b1/verification/apk-integrity.json',pack+'native/android/preparation.json'].map(evidence)});
console.log(JSON.stringify({passed:true,zip,apk}));
