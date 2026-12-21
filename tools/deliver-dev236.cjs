'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');process.chdir(root);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),format=v=>JSON.stringify(v,null,2)+'\n',hash=W.fileHash,put=(f,v)=>fs.writeFileSync(f,format(v)),fresh=(f,v)=>fs.writeFileSync(f,v,{flag:'wx'});
const statePath='docs/project-state.json',s=read(statePath),c=s.candidate,fp=c.fingerprint,rt=fp.runtimeSHA256,r=read(c.acceptance),prev=s.latestNativeDelivery;
assert.equal(c.tag,'b21');assert.equal(c.version,'2.1.2');assert.equal(c.preview,false);assert.equal(c.formalRelease,true);assert.equal(s.task.id,'DEV-236');assert.equal(prev.version,'2.1.1');assert.equal(hash(prev.receipt),prev.receiptSHA256);
const profile=require('./native2120-profile.cjs').locate(c).profile,dist=profile.work+'/dist/',logs=profile.reports+'/',name='灰烬交汇_v'+c.version,srcFile=dist+name+'_游戏源码.zip',srcEvidence=logs+'game-archive.json',receiptPath='docs/releases/2.1.2.json';
const py=args=>execFileSync('py',['-3','-B',...args],{encoding:'utf8',windowsHide:true});
const ref=p=>{const b=read(p);assert.equal(b.passed,true,p);assert.equal(b.runtimeSHA256||b.resources?.runtimeSHA256||b.fingerprint?.runtimeSHA256||b.workflowFingerprint?.runtimeSHA256,rt,p);return {path:p,kind:'report',sha256:hash(p),runtimeSHA256:rt}};
function archive(){
 W.gate({root,phase:'package'});
 py(['tools/archive-formal-game.py',c.game,c.inventory,srcFile]);
 const report={passed:true,version:c.version,runtimeSHA256:rt,fingerprint:fp,inventorySHA256:hash(c.inventory),sourceSHA256:hash(c.source),filesVerified:Object.keys(read(c.inventory).files).length,archive:srcFile,bytes:fs.statSync(srcFile).size,sha256:hash(srcFile)};
 assert.equal(report.inventorySHA256,c.inventorySHA256);assert.equal(report.sourceSHA256,c.sourceSHA256);
 if(fs.existsSync(srcEvidence))assert.deepEqual(read(srcEvidence),report);else fresh(srcEvidence,format(report));console.log('Archived',report.filesVerified,report.bytes,report.sha256);
}
function deliver(){
 const parent=fs.realpathSync.native(path.dirname(prev.directory)),out=path.join(parent,name),stage=path.join(parent,'.'+name+'-staging-'+rt.slice(0,12));
 assert.equal(path.dirname(out),parent);assert.equal(path.dirname(stage),parent);assert(!fs.existsSync(out),out);assert(!fs.existsSync(receiptPath),receiptPath);
 const progress=ref('reports/dev236/earned-b21/1797684448598/report.json');
 const edge=read(progress.path).edge;assert.equal(edge.enabled,true);assert.equal(edge.victory.winner,'A');assert.equal(edge.reloaded.available,true);
 const launcherTests=ref(logs+'pc/terminal-validated/tests.json');
 const cache=read(launcherTests.path);assert.equal(cache.testSHA256,hash('tools/test-dev236-terminal.cjs'));
 assert.deepEqual(cache.nativeLayoutScales,[100,150,200]);assert.equal(cache.isolatedCachePasses.length,3);assert(cache.isolatedCachePasses[2].repaired);
 for(const proof of cache.files)assert.equal(hash(proof.path),proof.sha256);
 const platforms={},files=[],artifacts=[];
 function add(f){const filename=path.basename(f),item={file:path.join(out,filename),sha256:hash(f),bytes:fs.statSync(f).size};files.push({f,filename,...item});return item}
 for(const platform of ['pc','android']){
  const folder=logs+platform+'/',native=read(folder+'artifact.json'),a=native.artifact;
  assert.equal(native.passed,true);assert.deepEqual(native.fingerprint,fp);assert.equal(a.platform,platform);
  const proof=ref(a.proof.path),p=read(proof.path),entry=ref(folder+(platform==='pc'?'normal-entry':'apk-touch-entry')+'.json'),trial=ref(folder+'trial-entry.json');
  assert.equal(a.proof.sha256,proof.sha256);assert.equal(c.sourceSHA256,p.sourceSHA256);
  const item=add(a.path);assert.equal(item.bytes,a.bytes);assert.equal(item.sha256,a.sha256);
  assert.equal(read(trial.path).developerMode.passed,true);const row=r.cases.find(i=>i.target===platform&&i.surface==='package-integrity');assert(row&&row.phase==='deliver');
  row.status='passed';row.environment={device:'platform',mode:platform==='pc'?'Windows PC · 真实 EXE 解包及入口':'APK 签名和资源核验 · Edge 模拟触屏'};row.evidence=[proof,entry,trial,ref(folder+'artifact.json')];
  for(const i of read(trial.path).shots||[]){assert.equal(hash(i.path),i.sha256);row.evidence.push({path:i.path,kind:'image',sha256:i.sha256,runtimeSHA256:rt})}
  const record=platforms[platform]={...item,proof:proof.path,proofSHA256:proof.sha256,entry,trial};
  if(platform==='pc'){record.nativeVersion=p.nativeVersion;assert.equal(record.nativeVersion,'2.1.2.0');assert(p.checks.actualHost&&p.checks.actualExeExtraction&&p.checks.allExtractedAssetHashes)}
  else{
   for(const key of ['applicationId','versionCode','previousVersionCode','signerSHA256','upgradeContinuityVerified','signatureVerified','alignmentVerified'])record[key]=p[key];
   record.actualAndroidDeviceTested=false;const old=read(prev.receipt).platforms.android;
   assert.equal(record.signerSHA256,old.signerSHA256);assert.equal(record.applicationId,old.applicationId);assert.equal(record.previousVersionCode,old.versionCode);assert.equal(record.versionCode,2010200);assert(record.upgradeContinuityVerified&&record.signatureVerified&&record.alignmentVerified);
  }
  artifacts.push(a);
 }
 const sourceProof=ref(srcEvidence),details=read(srcEvidence),portable=add(srcFile);
 assert.equal(details.sha256,portable.sha256);assert.equal(details.inventorySHA256,c.inventorySHA256);assert.equal(details.sourceSHA256,c.sourceSHA256);assert.equal(details.filesVerified,Object.keys(read(c.inventory).files).length);
 assert.equal(add(c.inventory).sha256,c.inventorySHA256);assert.equal(add(c.source).sha256,c.sourceSHA256);
 c.artifacts=artifacts;s.task.requirements.find(i=>i.id==='DEV-236-03').status='verified';
 assert(r.cases.length===38&&r.cases.every(i=>i.status==='passed'));
 put(c.acceptance,r);put(statePath,s);
 const gate=W.gate({root,phase:'deliver'});assert(gate.passed);
 if(!fs.existsSync(stage))fs.mkdirSync(stage);assert.equal(fs.realpathSync.native(stage),stage);
 for(const i of files){const dest=path.join(stage,i.filename);if(!fs.existsSync(dest))fs.copyFileSync(i.f,dest,fs.constants.COPYFILE_EXCL);assert.equal(hash(dest),i.sha256)}
 const pcFolder=name+'_PC',expanded=JSON.parse(py(['tools/extract-duke212.py',path.join(stage,pcFolder+'.zip'),path.join(stage,pcFolder)]));
 for(const [key,h] of Object.entries(expanded))assert.equal(hash(path.join(stage,pcFolder,key)),h);
 const exe=Object.keys(expanded).find(n=>n.endsWith('.exe'));
 const info='更新与使用说明.md',guide=fs.readFileSync('docs/releases/2.1.2-notes.md','utf8').replace('@@EXE@@',pcFolder+'/'+exe);
 const writeSame=(f,v)=>{if(fs.existsSync(f))assert.equal(fs.readFileSync(f,'utf8'),v);else fresh(f,v)};
 writeSame(path.join(stage,info),guide);
 const sums=[...files.map(i=>[i.filename,i.sha256]),[info,hash(path.join(stage,info))],...Object.entries(expanded).map(([k,h])=>[pcFolder+'/'+k,h])].map(([file,h])=>h+'  '+file+'\r\n').join('');
 writeSame(path.join(stage,'SHA256SUMS.txt'),sums);
 assert.deepEqual(fs.readdirSync(stage).sort(),[pcFolder,info,'SHA256SUMS.txt',...files.map(i=>i.filename)].sort());
 assert.deepEqual(fs.readdirSync(path.join(stage,pcFolder)).sort(),Object.keys(expanded).sort());
 assert(!fs.existsSync(out));fs.renameSync(stage,out);
 for(const f of files)assert.equal(hash(f.file),f.sha256);
 for(const e of artifacts)e.path=platforms[e.platform].file;
 platforms.pc.executable=path.join(out,pcFolder,exe);platforms.pc.executableSHA256=expanded[exe];assert.equal(cache.exeSHA256,expanded[exe]);assert.equal(cache.zipSHA256,platforms.pc.sha256);
 const delivery={schema:1,passed:true,version:c.version,preview:false,formalRelease:true,createdAt:new Date().toISOString(),source:read(c.source),sourceReceipt:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,directory:out,fingerprint:fp,platforms,gameArchive:{...portable,proof:sourceProof},acceptance:{path:c.acceptance,sha256:hash(c.acceptance)},validation:{workflowGate:gate,passedCases:r.cases.length,earnedWithDev:progress,launcherTests},cloudDeployed:false};
 fresh(receiptPath,format(delivery));(s.nativeDeliveryHistory??=[]).push(prev);
 s.latestNativeDelivery={version:c.version,receipt:receiptPath,receiptSHA256:hash(receiptPath),source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,fingerprint:fp,directory:out,cloudDeployed:false};
 s.task.stage='delivered';s.task.status='complete';s.task.remaining=[];s.task.results.deliveryCases=2;s.task.results.earnedWithDev=progress;s.task.results.launcherTests=launcherTests;s.task.results.launcherCheck='补测使用 tools/test-dev236-terminal.cjs。旧辅助测试将错误页高度误写成 178，已按 Terminal.cs 的 251 及等比舍入逐档核对。';s.task.delivery=s.latestNativeDelivery;s.task.limitations=r.limitations;s.updatedAt=delivery.createdAt;
 s.task.nextAction=s.nextAction='2.1.2 电脑与安卓正式版已本地交付。未部署、未推送。续接以 latestNativeDelivery 和已冻结的 2.1.2 为准。安卓真机、硬件性能和公网待独立验证。';
 s.maintenanceSources.push({area:'dev236',paths:['tools/release-dev236.cjs','tools/boss-dev236.cjs','tools/accept-dev236.cjs','tools/test-dev236-terminal.cjs','tools/test-dev236-progress.cjs','tools/test-dev236-ui.cjs','tools/test-dev236-qr.cjs','tools/native2120.cjs','tools/native2120-entry.cjs','tools/native2120-profile.cjs','tools/native2120-pc.cjs','tools/deliver-dev236.cjs','docs/releases/2.1.2-notes.md',c.source,c.inventory,c.acceptance],verification:'保留实际试炼、AI 和普通模式的条件，开发模式仅作为本机的可选资格。2.1.2 合入 BOSS-235。'});
 put(statePath,s);
 console.log('Delivery',out,exe,delivery.validation.passedCases);
}
if(process.argv[2]==='archive')archive();else if(process.argv[2]==='deliver')deliver();else throw Error('Use archive or deliver');
