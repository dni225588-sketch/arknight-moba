'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('./workflow.cjs');
const S = require('./release-ray211.cjs');

const s = S.read(S.stateFile);
const c = s.candidate;
assert.equal(s.task.id, S.id);
assert.equal(c.source, S.source);
const ctx = W.context(S.root,c);
const receipt = S.read(c.acceptance);
const previous = S.read('docs/releases/2.0.10.json');
const directory = path.join(path.dirname(previous.directory),'灰烬交汇_v'+S.version);
const deliveryFile = 'docs/releases/'+S.version+'.json';
const files = [];
const platforms = {};
const staged = [];

function report(file) {
  const data=S.read(file);
  assert.equal(data.passed,true,file);
  assert.equal(data.runtimeSHA256 || data.fingerprint?.runtimeSHA256 || data.workflowFingerprint?.runtimeSHA256,ctx.fp.runtimeSHA256,file);
  return {data,ref:{path:file,sha256:S.hash(file),kind:'report',runtimeSHA256:ctx.fp.runtimeSHA256}};
}

for (const [platform,suffix,proofName] of [['pc','PC.zip','proof.json'],['android','安卓.apk','apk-integrity.json']]) {
  const name='灰烬交汇_v'+S.version+'_'+suffix;
  const input='.local/ray211/dist/'+name;
  const {data,ref}=report(S.reports+'/'+platform+'/'+proofName);
  assert.deepEqual(data.fingerprint||data.workflowFingerprint,ctx.fp);
  assert.equal(data.version,S.version);
  const bytes=fs.statSync(input).size;
  const sha256=S.hash(input);
  assert.equal(sha256,data.zip?.sha256||data.sha256,platform);
  const row=receipt.cases.find(v=>v.target===platform && v.surface==='package-integrity');
  row.status='passed';row.environment={device:'platform',platform};row.evidence=[ref];
  const identity={};
  if(platform==='android') {
    assert.equal(data.signerSHA256,previous.platforms.android.signerSHA256);
    assert.equal(data.previousVersionCode,previous.platforms.android.versionCode);
    assert.equal(data.applicationId,previous.platforms.android.applicationId);
    const entry=report(S.reports+'/android/apk-touch-entry.json');
    assert.equal(entry.data.apkSHA256,sha256);
    row.evidence.push(entry.ref);
    for(const key of ['applicationId','versionCode','previousVersionCode','signerSHA256','upgradeContinuityVerified','actualAndroidDeviceTested']) identity[key]=data[key];
  } else identity.nativeVersion=data.nativeVersion;
  staged.push({platform,path:input,bytes,sha256,proof:{path:ref.path,sha256:ref.sha256}});
  platforms[platform]={file:path.join(directory,name),bytes,sha256,proof:ref.path,proofSHA256:ref.sha256,...identity};
  files.push({name,input,sha256});
}

c.artifacts=staged;
const cleanup=report(S.reports+'/cleanup.json');
const cleanupRow=receipt.cases.find(v=>v.target==='old-build-cleanup');
assert.equal(cleanupRow.status,'passed','Cleanup scope and maintenance paths must be registered');
cleanupRow.evidence=[...cleanupRow.evidence.filter(e=>e.path!==cleanup.ref.path),cleanup.ref];
for(const req of s.task.requirements.filter(r=>r.phase==='deliver')) req.status='verified';
s.task.stage='verify_delivery';
S.save(c.acceptance,receipt);
S.save(S.stateFile,s);
const gate=W.gate({root:S.root,phase:'deliver'});
assert.deepEqual(gate.fingerprint,ctx.fp);
const notes='docs/releases/'+S.version+'.md';
files.push({name:path.basename(S.source),input:S.source,sha256:c.sourceSHA256},
  {name:path.basename(S.inventory),input:S.inventory,sha256:c.inventorySHA256},
  {name:'更新与使用说明.md',input:notes,sha256:S.hash(notes)});
const sums=files.map(f=>f.sha256+'  '+f.name).join('\r\n')+'\r\n';
function verifyDelivery(dir) {
  for(const f of files) assert.equal(S.hash(path.join(dir,f.name)),f.sha256,f.name);
  assert.equal(fs.readFileSync(path.join(dir,'SHA256SUMS.txt'),'utf8'),sums);
}
if(!fs.existsSync(directory)) {
  const staging=fs.mkdtempSync(path.join(path.dirname(directory),'.交付-'+S.version+'-'));
  for(const f of files) fs.copyFileSync(f.input,path.join(staging,f.name),fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(path.join(staging,'SHA256SUMS.txt'),sums,{flag:'wx'});
  verifyDelivery(staging);
  fs.renameSync(staging,directory);
}
verifyDelivery(directory);
S.save(S.reports+'/delivery-gate.json',gate);
const published={schema:1,passed:true,version:S.version,preview:false,formalRelease:true,
  createdAt:fs.existsSync(deliveryFile)?S.read(deliveryFile).createdAt:new Date().toISOString(),directory,
  source:ctx.meta,sourceReceipt:S.source,sourceSHA256:c.sourceSHA256,inventory:S.inventory,inventorySHA256:c.inventorySHA256,
  fingerprint:ctx.fp,platforms,acceptance:{path:S.acceptance,sha256:S.hash(S.acceptance)},
  validation:{workflowGate:gate,rankChecks:report(S.reports+'/rules.json').ref,cleanup:cleanup.ref},cloudDeployed:false};
S.frozen(deliveryFile,S.json(published));
s.project.currentDistributionVersion=S.version;s.project.currentMaintenanceSource=S.source;
if(s.latestNativeDelivery.version!==S.version) (s.nativeDeliveryHistory??=[]).push(s.latestNativeDelivery);
s.latestNativeDelivery={version:S.version,receipt:deliveryFile,receiptSHA256:S.hash(deliveryFile),source:S.source,sourceSHA256:c.sourceSHA256,
  inventory:S.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,directory,cloudDeployed:false};
const issue=s.openIssues.find(v=>v.id==='RAY-Q-RANK-HUD');
Object.assign(issue,{status:'resolved',implementationTask:S.id,resolution:S.source,verification:S.acceptance});
s.task.status='complete';s.task.stage='delivered';s.task.remaining=[];
s.task.cleanup=cleanup.ref;s.task.nextAction=s.nextAction='2.0.11 已交付，可从桌面版本目录启动。';
s.updatedAt=new Date().toISOString();
S.save(S.stateFile,s);
console.log(directory);
