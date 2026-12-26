'use strict';

// Prepare an already delivered native release for its independently authorized cloud rollout.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const S=require('./release-ray211.cjs');
const W=require('./workflow.cjs');
const id='CLOUD-211';
const acceptance='docs/acceptance/CLOUD-211.json';
const product='docs/releases/2.0.11.json';
const reports='reports/cloud211';
const out=path.resolve('.local/cloud211/workflow');
const s=S.read(S.stateFile);
assert.equal(s.latestNativeDelivery.receipt,product);
assert.equal(S.hash(product),s.latestNativeDelivery.receiptSHA256);
const delivered=S.read(product),native=s.candidate;
const ctx=W.context(S.root,native);
assert.deepEqual(ctx.fp,delivered.fingerprint);
assert.equal(native.game,delivered.source.game);
const runtime=ctx.fp.runtimeSHA256;
const netPath=reports+'/preflight-room.json';
const net=S.read(netPath);
assert(net.passed && net.assertions.length>=8 && net.minimumObservedSpectatorDelayMs>=10000);
assert.equal(net.sourceSHA256,native.sourceSHA256);
assert.equal(net.coreSHA256,ctx.fp.coreSHA256);
assert.equal(net.runtimeSHA256,runtime);
assert.equal(net.capability,ctx.fp.capability);
const ref=file=>({kind:'report',path:file,sha256:S.hash(file),runtimeSHA256:runtime});
if (s.task.id!==id) {
  assert.equal(s.task.status,'complete');
  const gate=W.gate({root:S.root,phase:'deliver'});
  assert.deepEqual(gate.fingerprint,ctx.fp);
  assert.equal(S.hash(delivered.acceptance.path),delivered.acceptance.sha256);
  const nativeReport=reports+'/native-handoff.json';
  for(const entry of Object.values(delivered.platforms)) assert.equal(S.hash(entry.file),entry.sha256);
  S.save(nativeReport,{passed:true,runtimeSHA256:runtime,sourceSHA256:native.sourceSHA256,inventorySHA256:native.inventorySHA256,formalReceiptSHA256:S.hash(product),nativePackageHashes:Object.fromEntries(Object.entries(delivered.platforms).map(([p,v])=>[p,v.sha256])),gate});
  const affected=[{category:'network',targets:['cloud211']},{category:'docs',targets:['formal211']}];
  const requirements=[
   {id:id+'-R1',text:'将已交付的 2.0.11 源用于云大厅，切换前验证建房、准备、视野、重连和观战。',...affected[0],status:'verified'},
   {id:id+'-R2',text:'重新核对正式双端交付与服务端同源，生成可在服务器独立验证的部署胶囊。',...affected[1],status:'verified'}
  ];
  const scope=affected.map((a,i)=>({...a,requirements:[requirements[i].id]}));
  const cases=W.requiredCases(scope,S.read(s.rules.templates)).map(row=>({...row,status:'passed',environment:{device:row.device},evidence:[ref(row.category==='network'?netPath:nativeReport)]}));
  const receipt={schema:1,id,version:native.version,status:'approved',approvedAt:new Date().toISOString(),rules:W.rulesFP(S.root,s),fingerprint:ctx.fp,scope,cases,
    limitations:['联网回归在部署前使用本地同源服务。切换、回滚目录、真实公网双端房间码加入、测试房间释放独立记录。']};
  S.frozen(acceptance,S.json(receipt));
  s.taskHistory.push(s.task);
  (s.formalCandidateHistory??=[]).push(native);
  s.candidate={...native,acceptance,targets:['cloud'],artifacts:[],nativeDelivery:product};
  s.task={id,summary:'同步 2.0.11 云大厅，实测安卓入口凭码联机，并制作启动界面三款审核稿。',authorized:true,authorizationSource:'用户要求将云服务器更新至 2.0.11，测试手机开房、朋友凭码加入，界面先出稿审核。',kind:'cloud-release',status:'in_progress',stage:'deploy',sourceBaseline:native.source,requirements,affected,
    followup:[{id:id+'-LIVE',text:'核对切换前后目录、哈希、回滚与公网版本。'},{id:id+'-ROOM',text:'从两个独立客户端实测手机开房及凭码入房，并在测试后退出。'},{id:id+'-UI',text:'交付三款启动界面修改稿供审核，再决定实装。'}],
    remaining:['服务器切换及远端核验','公网手机建房与朋友凭码加入','三版界面预览'],nextAction:'核验远端胶囊与空房状态，事务切换云服务。'};
  s.updatedAt=new Date().toISOString();s.nextAction=s.task.nextAction;
  S.save(S.stateFile,s);
}
assert.equal(s.candidate.acceptance,acceptance);
let exported;
if(!fs.existsSync(out)){
  exported=W.exportDeployment({root:S.root,game:native.game,out});
  S.save(reports+'/capsule.json',exported);
} else {
  exported=S.read(reports+'/capsule.json');assert.equal(exported.bundleSHA256,S.hash(path.join(out,'bundle.json')));
}
const verified=W.verifyDeploymentBundle({game:native.game,bundle:out});
assert.equal(verified.runtimeSHA256,runtime);S.save(reports+'/capsule-verified.json',verified);
console.log(JSON.stringify({out,bundleSHA256:exported.bundleSHA256,version:verified.version}));
