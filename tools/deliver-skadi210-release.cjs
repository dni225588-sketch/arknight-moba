'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const W=require('./workflow.cjs'),S=require('./release-skadi210.cjs');
const s=S.read(S.stateFile),c=s.candidate;assert.equal(s.task.id,S.id);assert.equal(c.source,S.source);
const ctx=W.context(S.root,c),receipt=S.read(c.acceptance),rt=ctx.fp.runtimeSHA256;
const localDist='.local/skadi210/formal-dist',delivery='docs/releases/2.0.10.json',notes='docs/releases/2.0.10.md';
const names={pc:'灰烬交汇_v2.0.10_PC.zip',android:'灰烬交汇_v2.0.10_安卓.apk'};
const proofs={pc:S.reports+'/pc/proof.json',android:S.reports+'/android/apk-integrity.json'};
const currentProof={};
for(const [platform,file] of Object.entries(proofs)){
  const proof=S.read(file);assert.equal(proof.passed,true);assert.deepEqual(proof.fingerprint||proof.workflowFingerprint,ctx.fp);assert.equal(proof.version,S.version);
  const artifact=localDist+'/'+names[platform],bytes=fs.statSync(artifact).size,sha256=S.hash(artifact);
  assert.equal(sha256,proof.zip?.sha256||proof.sha256,platform);
  currentProof[platform]={platform,path:artifact,bytes,sha256,proof:{path:file,sha256:S.hash(file)}};
  const row=receipt.cases.find(v=>v.target===platform&&v.surface==='package-integrity');
  row.status='passed';row.environment={device:'platform',platform};row.evidence=[{...currentProof[platform].proof,kind:'report',runtimeSHA256:rt}];
  if(platform==='android'){
    const touchPath=S.reports+'/android/apk-touch-entry.json';
    const entry=S.read(touchPath);
    assert.equal(entry.passed,true,'Android packaged touch entry');
    assert.equal(entry.runtimeSHA256,rt);
    assert.equal(entry.apkSHA256,sha256);
    row.evidence.push({path:touchPath,sha256:S.hash(touchPath),kind:'report',runtimeSHA256:rt});
  }
}
c.artifacts=Object.values(currentProof);
for(const req of s.task.requirements.filter(r=>r.phase==='deliver'))req.status='verified';
s.task.stage='verify_delivery';S.save(c.acceptance,receipt);S.save(S.stateFile,s);
const gate=W.gate({root:S.root,phase:'deliver'});assert.deepEqual(gate.fingerprint,ctx.fp);
const parent=path.join(os.homedir(),'Desktop','项目','Arknight MOBA');assert(fs.statSync(parent).isDirectory());
const dest=path.join(parent,'灰烬交汇_v2.0.10');
const files=[...c.artifacts.map(a=>[a.path,names[a.platform],a.sha256]),[S.source,'2.0.10-source.json',c.sourceSHA256],[S.inventory,'2.0.10-files.json',c.inventorySHA256],[notes,'更新与使用说明.md',S.hash(notes)]];
const sums=files.map(([,name,h])=>h+'  '+name).join('\r\n')+'\r\n';
function verifyDir(dir){for(const [,name,h] of files)assert.equal(S.hash(path.join(dir,name)),h,name);assert.equal(fs.readFileSync(path.join(dir,'SHA256SUMS.txt'),'utf8'),sums);}
if(!fs.existsSync(dest)){
  const staging=fs.mkdtempSync(path.join(parent,'.交付-2.0.10-'));
  for(const [f,name] of files)fs.copyFileSync(f,path.join(staging,name),fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(path.join(staging,'SHA256SUMS.txt'),sums,{flag:'wx'});verifyDir(staging);
  fs.renameSync(staging,dest);
}
verifyDir(dest);S.save(S.reports+'/delivery-gate.json',gate);
const pc=S.read(proofs.pc),android=S.read(proofs.android);
const platforms=Object.fromEntries(c.artifacts.map(a=>[a.platform,{file:path.join(dest,names[a.platform]),bytes:a.bytes,sha256:a.sha256,proof:a.proof.path,proofSHA256:a.proof.sha256}]));
Object.assign(platforms.pc,{nativeVersion:pc.nativeVersion});
Object.assign(platforms.android,{version:S.version,versionCode:android.versionCode,previousVersionCode:android.previousVersionCode,applicationId:android.applicationId,signerSHA256:android.signerSHA256,upgradeContinuityVerified:android.upgradeContinuityVerified,actualAndroidDeviceTested:android.actualAndroidDeviceTested===true});
const published={schema:1,passed:true,version:S.version,preview:false,formalRelease:true,createdAt:fs.existsSync(delivery)?S.read(delivery).createdAt:new Date().toISOString(),directory:dest,source:ctx.meta,sourceReceipt:S.source,sourceSHA256:c.sourceSHA256,inventory:S.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,platforms,acceptance:{path:S.acceptance,sha256:S.hash(S.acceptance)},validation:{workflowGate:gate,ranks:S.reports+'/ranks.json',rankEvidenceSHA256:S.hash(S.reports+'/ranks.json')},cloudDeployed:false};
S.frozen(delivery,S.json(published));
s.project.currentDistributionVersion=S.version;s.project.currentMaintenanceSource=S.source;
if(s.latestNativeDelivery?.version!==S.version){s.nativeDeliveryHistory??=[];s.nativeDeliveryHistory.push(s.latestNativeDelivery);}
s.latestNativeDelivery={version:S.version,receipt:delivery,receiptSHA256:S.hash(delivery),source:S.source,sourceSHA256:c.sourceSHA256,inventory:S.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,directory:dest,cloudDeployed:false};
s.task.status='complete';s.task.stage='delivered';s.task.remaining=[];s.nextAction=s.task.nextAction='2.0.10 正式版已本地交付，可从桌面交付目录使用。云端状态另行维护。';s.updatedAt=new Date().toISOString();S.save(S.stateFile,s);console.log(dest);
