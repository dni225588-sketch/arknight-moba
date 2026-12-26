'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const W = require('./workflow.cjs');
const S = require('./release225.cjs');

const name = '灰烬交汇_v' + S.version;
const dist = '.local/rel225/dist/';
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
  const before=S.hash(S.stateFile);
  const ctx=W.context(S.root,c), previous=S.read('docs/releases/2.0.13.json');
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
    const dir=S.reports+'/native/'+platform+'/',proof=ref(dir+proofName),entry=ref(dir+entryName);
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
  const uiProof=ref(S.reports+'/ui/summary.json');
  const ui=S.read(uiProof.path);
  assert.equal(ui.totals.passes,24);
  assert.equal(ui.totals.cues.length,7);
  state.task.uiReview={...uiProof,totals:ui.totals};
  receipt.limitations=[...new Set([...receipt.limitations,
    '电脑训练面板底部与技能栏局部重叠，可滚动面板操作。横屏触控模拟中部分图标下沿被名称条遮住，仍可点选。',
    'APK 初次验收时本机读包测试服务拒绝连接，调整测试并发和队列后，使用同一签名 APK 重测通过。'
  ])];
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
  c.artifacts=artifacts;state.task.requirements.find(r=>r.id==='REL-225-04').status='verified';
  assert.equal(S.hash(S.stateFile),before,'State changed during delivery');
  S.save(c.acceptance,receipt);S.save(S.stateFile,state);
  const gate=W.gate({root:S.root,phase:'deliver'});
  const verified=S.hash(S.stateFile);
  assert.equal(path.dirname(out),root);assert.equal(path.dirname(staging),root);
  assert.equal(fs.realpathSync.native(folder).toLowerCase(),folder.toLowerCase());
  assert.deepEqual(fs.readdirSync(folder).sort(),[...files.map(x=>x.filename),'SHA256SUMS.txt'].sort());
  if(folder===staging){assert(!fs.existsSync(out));fs.renameSync(staging,out);}
  for(const f of files)assert.equal(S.hash(path.join(out,f.filename)),f.sha256);
  const delivery='docs/releases/'+S.version+'.json';
  S.frozen(delivery,S.json({schema:1,passed:true,version:S.version,preview:false,formalRelease:true,
    createdAt:fs.existsSync(delivery)?S.read(delivery).createdAt:new Date().toISOString(),
    source:ctx.meta,sourceReceipt:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,
    directory:out,fingerprint:ctx.fp,platforms,gameArchive:{...portable,proof:sourceProof},acceptance:{path:c.acceptance,sha256:S.hash(c.acceptance)},validation:{workflowGate:gate,uiProof},cloudDeployed:false}));
  if(state.latestNativeDelivery.version!==S.version) (state.nativeDeliveryHistory??=[]).push(state.latestNativeDelivery);
  state.latestNativeDelivery={version:S.version,receipt:delivery,receiptSHA256:S.hash(delivery),source:c.source,sourceSHA256:c.sourceSHA256,
    inventory:c.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,directory:out,cloudDeployed:false};
  state.project.currentDistributionVersion=S.version;state.project.currentMaintenanceSource=c.source;
  assert.equal(verified,S.hash(S.stateFile),'Concurrent state change');
  state.task.stage='delivered';state.task.status='complete';state.task.remaining=[];
  state.task.delivery=state.latestNativeDelivery;
  state.task.limitations=receipt.limitations;
  state.task.nextAction=state.nextAction='2.1.0 本地双端包已交付。公网服务器与 GitHub 未变。后续可独立验证安卓真机、同版本联机及多人团战长帧。';
  if(!state.maintenanceSources.some(v=>v.area==='release225'))state.maintenanceSources.push({area:'release225',paths:[
    ...Object.keys(ctx.meta.sourceBuildInputs),'tools/native225.cjs','tools/native225-apk-entry.cjs','tools/native225-profile.cjs','tools/native225-profile.json','tools/formal-release-profile.cjs',
    'tools/logic225.cjs','tools/ui225.cjs','tools/smoke225.cjs','tools/effects225.cjs','tools/bench-map217.cjs','tools/accept225.cjs','tools/deliver225.cjs',
    c.acceptance,c.source,c.inventory,delivery,'docs/releases/2.1.0.md'
  ],verification:'新版本从正式收据校验字节，保留 2.0.13 和独立预览。合包与交付按工作流分阶段验证。'});
  state.updatedAt=new Date().toISOString();S.save(S.stateFile,state);console.log(out);
}

if (process.argv[2]==='archive') archive();
else if(process.argv[2]==='deliver') deliver();
else throw Error('Use archive or deliver.');
