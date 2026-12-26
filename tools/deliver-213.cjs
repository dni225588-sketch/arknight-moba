'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const W = require('./workflow.cjs');
const S = require('./release-213.cjs');

const name = '灰烬交汇_v' + S.version;
const dist = '.local/release213/dist/';
const sourceZip = name + '_游戏源码.zip';
const sourceReport = S.reports + '/game-archive.json';

function archive() {
  W.gate({root:S.root,phase:'package'});
  const windows=process.platform==='win32';
  execFileSync(windows?'py':'python3',[...(windows?['-3']:[]),'tools/archive-formal-game.py',S.game,S.inventory,dist+sourceZip],{stdio:'inherit'});
  S.save(sourceReport,{
    passed:true,version:S.version,runtimeSHA256:S.read(S.source).runtimeSHA256,
    inventorySHA256:S.hash(S.inventory),sourceSHA256:S.hash(S.source),
    filesVerified:Object.keys(S.read(S.inventory).files).length,archive:dist+sourceZip,
    bytes:fs.statSync(dist+sourceZip).size,sha256:S.hash(dist+sourceZip)
  });
}

function deliver() {
  const state=S.read(S.stateFile), c=state.candidate;
  assert.equal(state.task.id,S.id); assert.equal(c.source,S.source); assert.equal(c.preview,false);
  const ctx=W.context(S.root,c), previous=S.read('docs/releases/2.0.12.json');
  const root=fs.realpathSync.native(path.dirname(previous.directory));
  const out=path.join(root,name), staging=path.join(root,'.待交付-'+S.id);
  const folder=fs.existsSync(out)?out:staging;
  if (fs.existsSync(folder)) assert.equal(fs.realpathSync.native(folder).toLowerCase(),folder.toLowerCase());
  const receipt=S.read(c.acceptance),files=[],artifacts=[],platforms={};
  function ref(file) {
    const report=S.read(file);
    assert.equal(report.passed,true,file);
    assert.equal(report.runtimeSHA256||report.workflowFingerprint?.runtimeSHA256,ctx.fp.runtimeSHA256,file);
    return {path:file,kind:'report',sha256:S.hash(file),runtimeSHA256:ctx.fp.runtimeSHA256};
  }
  function add(input,filename=path.basename(input)) {
    const sha256=S.hash(input),bytes=fs.statSync(input).size;
    files.push({input,filename,sha256,bytes}); return {sha256,bytes,file:path.join(out,filename)};
  }
  for (const [platform,filename,proofName,entryName] of [
    ['pc',name+'_PC.zip','proof.json','normal-entry.json'],
    ['android',name+'_安卓.apk','apk-integrity.json','apk-touch-entry.json']
  ]) {
    const dir=S.reports+'/'+platform+'/',proof=ref(dir+proofName),entry=ref(dir+entryName);
    const r=S.read(proof.path),input=dist+filename,item=add(input);
    assert.equal(r.version,S.version);assert.deepEqual(r.fingerprint||r.workflowFingerprint,ctx.fp);
    assert.equal(r.zip?.sha256||r.sha256,item.sha256);
    platforms[platform]={...item,proof:proof.path,proofSHA256:proof.sha256};
    const evidence=[proof,entry];
    if (platform==='pc') {
      assert(r.checks.actualHost && r.checks.actualExeExtraction && r.checks.allExtractedAssetHashes);
      assert.equal(r.nativeVersion,S.version+'.0');platforms.pc.nativeVersion=r.nativeVersion;
    } else {
      assert.equal(S.read(entry.path).apkSHA256,item.sha256);
      assert.equal(r.applicationId,previous.platforms.android.applicationId);
      assert.equal(r.signerSHA256,previous.platforms.android.signerSHA256);
      assert.equal(r.previousVersionCode,previous.platforms.android.versionCode);
      assert(r.upgradeContinuityVerified && r.versionCode>r.previousVersionCode);
      for (const key of ['applicationId','versionCode','previousVersionCode','signerSHA256','upgradeContinuityVerified','actualAndroidDeviceTested']) platforms.android[key]=r[key];
    }
    artifacts.push({platform,path:input,sha256:item.sha256,bytes:item.bytes,proof:{path:proof.path,sha256:proof.sha256}});
    const row=receipt.cases.find(r=>r.target===platform && r.surface==='package-integrity');
    assert(row,platform);Object.assign(row,{status:'passed',environment:{device:'platform',platform},evidence});
  }
  const sourceProof=ref(sourceReport),sourceDetails=S.read(sourceReport),portable=add(dist+sourceZip);
  assert.equal(sourceDetails.sha256,portable.sha256);assert.equal(sourceDetails.inventorySHA256,c.inventorySHA256);
  assert.equal(sourceDetails.sourceSHA256,c.sourceSHA256);
  add(c.source);add(c.inventory);add('docs/releases/'+S.version+'.md','更新与使用说明.md');
  const checksums=files.map(f=>f.sha256+'  '+f.filename).join('\r\n')+'\r\n';
  fs.mkdirSync(folder,{recursive:true});
  for (const f of files) {
    const target=path.join(folder,f.filename);
    if(folder===staging && !fs.existsSync(target)) fs.copyFileSync(f.input,target,fs.constants.COPYFILE_EXCL);
    assert.equal(S.hash(target),f.sha256,target);
  }
  const sums=path.join(folder,'SHA256SUMS.txt');
  if(folder===staging && !fs.existsSync(sums)) fs.writeFileSync(sums,checksums,{flag:'wx'});
  assert.equal(fs.readFileSync(sums,'utf8'),checksums);
  c.artifacts=artifacts;state.task.requirements.find(r=>r.id==='RELEASE-213-PACK').status='verified';
  S.save(c.acceptance,receipt);S.save(S.stateFile,state);
  const gate=W.gate({root:S.root,phase:'deliver'});
  if(folder===staging) fs.renameSync(staging,out);
  const delivery='docs/releases/'+S.version+'.json';
  S.frozen(delivery,S.json({schema:1,passed:true,version:S.version,preview:false,formalRelease:true,
    createdAt:fs.existsSync(delivery)?S.read(delivery).createdAt:new Date().toISOString(),
    source:ctx.meta,sourceReceipt:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,
    directory:out,fingerprint:ctx.fp,platforms,gameArchive:{...portable,proof:sourceProof},acceptance:{path:c.acceptance,sha256:S.hash(c.acceptance)},validation:{workflowGate:gate},cloudDeployed:false}));
  if(state.latestNativeDelivery.version!==S.version) (state.nativeDeliveryHistory??=[]).push(state.latestNativeDelivery);
  state.latestNativeDelivery={version:S.version,receipt:delivery,receiptSHA256:S.hash(delivery),source:c.source,sourceSHA256:c.sourceSHA256,
    inventory:c.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,directory:out,cloudDeployed:false};
  state.project.currentDistributionVersion=S.version;state.project.currentMaintenanceSource=c.source;
  if(state.task.publication.status!=='verified') {
    state.task.stage='publishing';state.task.status='in_progress';state.task.remaining=['在 GitHub 核验正式标签、源码和安装包'];
    state.nextAction=state.task.nextAction='核对 GitHub 上的正式源码提交与可下载安装包。';
  }
  state.updatedAt=new Date().toISOString();S.save(S.stateFile,state);console.log(out);
}

if (process.argv[2]==='archive') archive();
else if(process.argv[2]==='deliver') deliver();
else throw Error('Use archive or deliver.');
