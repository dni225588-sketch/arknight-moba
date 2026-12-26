'use strict';
// Host-only repack of 2.1.0. Do not replace or republish the original distribution.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const P=require('./build-pc226.cjs'),W=require('./workflow.cjs');
const root=P.root,file=f=>path.join(root,f),read=f=>P.read(file(f)),hash=f=>W.fileHash(file(f));
const write=(f,v)=>fs.writeFileSync(file(f),P.asJson(v)),report='reports/pc226/pc/';
const statePath='docs/project-state.json',taskPath='docs/PC-226-task.json',accept='docs/acceptance/PC-226.json';
const state=read(statePath),{candidate:c,task}=state,{ctx}=P.active(),fp=ctx.fp;
assert.equal(task.id,'PC-226');assert.deepEqual(c.targets,['pc']);assert.equal(c.acceptance,accept);
assert.equal(hash(c.nativeSource),c.nativeSourceSHA256);assert.deepEqual(task,read(taskPath));
const proof=read(report+'proof.json'),build=read(report+'build.json'),shell=read(report+'shell.json'),entry=read(report+'normal-entry.json'),prev=read('docs/releases/2.1.0.json');
for(const p of [proof,build,shell,entry]){
 assert(p.passed);assert.equal(p.runtimeSHA256,fp.runtimeSHA256);
 if(p!==entry)assert.deepEqual(p.fingerprint,fp);
}
assert(entry.quickPractice&&entry.errors.length===0);
assert(Object.values(proof.checks).every(Boolean));
assert.equal(proof.productVersion,'2.1.0+pc.1');
assert.equal(proof.exeSHA256,shell.exeSHA256);assert.equal(proof.exeSHA256,build.exe.sha256);
assert.equal(proof.zip.sha256,shell.zipSHA256);assert.equal(proof.zip.sha256,build.zip.sha256);
assert.equal(shell.verifiedGameFiles,Object.keys(ctx.inventory.files).length);assert.equal(shell.files.length,9);
const old=read('reports/rel225/native/pc/build.json').embeddedResources;
assert(!('splash.png' in proof.embeddedResources));
for(const [k,v] of Object.entries(old))if(k!=='splash.png')assert.equal(proof.embeddedResources[k],v,k);
assert.equal(W.fileHash(prev.platforms.pc.file),prev.platforms.pc.sha256);
const limitations=['仅重打 Windows 启动器，联机协议和游戏内容与 2.1.0 保持一致。未重新打包安卓或更新服务器。','在独立临时目录测试实际 EXE 的原生窗口、资源校验和本地服务。通过受控 Edge 使用软件渲染验证离线入口，未接管个人浏览器，未测试公网联机或硬件性能。'];
const evidence=(f,kind='report')=>({path:report+f,kind,runtimeSHA256:fp.runtimeSHA256,sha256:hash(report+f)});
if(process.argv[2]==='--register'){
 const a=read(accept),row=a.cases.find(x=>x.id.includes('package-integrity'));
 row.evidence=['proof.json','build.json','shell.json','normal-entry.json'].map(f=>evidence(f));
 for(const s of [...shell.files,...entry.shots]){
    const f=path.basename(s.file);assert.equal(hash(report+f),s.sha256);
    row.evidence.push(evidence(f,'image'));
 }
 row.status='passed';a.limitations=limitations;
 row.review={method:'visual',by:'Codex',note:'检查成品启动窗口、进度和重试界面，并核对从 ZIP 启动的游戏编成、部署与实战展示。'};
 W.receiptShape(a,ctx,{templates:read(state.rules.templates)});
 c.artifacts=[{platform:'pc',path:'.local/pc226/dist/'+P.zipName,sha256:proof.zip.sha256,bytes:proof.zip.bytes,proof:{path:report+'proof.json',sha256:hash(report+'proof.json')}}];
 task.requirements[1].status='verified';task.stage='deliver';task.remaining=['验证独立本地交付'];task.nextAction='通过 PC 交付检查后复制至独立目录。';
 write(accept,a);
}else{
 assert.equal(process.argv[2],'--deliver');assert.equal(task.stage,'deliver');
 const gate=W.gate({root,phase:'deliver',platform:'pc'});assert(gate.passed);assert.deepEqual(gate.fingerprint,fp);
 const directory=path.join(path.dirname(prev.directory),'灰烬交汇_v2.1.0_PC_R1');
 const delivery='docs/releases/PC-226.json';
 assert(!fs.existsSync(file(delivery)));
 const exe=path.join(directory,P.exeName),zip=path.join(directory,P.zipName);
 const copies=[[path.join(P.dist,P.zipName),zip,proof.zip.sha256],[build.exe.file,exe,proof.exeSHA256],
   [path.join(path.dirname(build.exe.file),'使用说明.txt'),path.join(directory,'使用说明.txt'),proof.embeddedResources['guide.txt']],
   [file(report+'files-150.png'),path.join(directory,'新版启动器.png'),hash(report+'files-150.png')]];
 fs.mkdirSync(directory);
 for(const [src,dst,sha] of copies){
  assert.equal(W.fileHash(src),sha);fs.copyFileSync(src,dst,fs.constants.COPYFILE_EXCL);assert.equal(W.fileHash(dst),sha);
 }
 P.put(path.join(directory,'SHA256SUMS.txt'),copies.map(([,dst,sha])=>sha+'  '+path.basename(dst)+'\r\n').join(''));
 const delivered={schema:1,passed:true,version:P.version,revision:proof.productVersion,createdAt:new Date().toISOString(),directory,
   source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,nativeSource:c.nativeSource,nativeSourceSHA256:c.nativeSourceSHA256,
   fingerprint:fp,acceptance:accept,acceptanceSHA256:hash(accept),original:state.latestNativeDelivery.receipt,platforms:{pc:{...c.artifacts[0],file:zip,exe,exeSHA256:proof.exeSHA256,nativeVersion:proof.nativeVersion}},
   cache:shell.passes,checks:proof.checks,cloudDeployed:false,limitations};
 P.put(file(delivery),P.asJson(delivered));
 const record={version:P.version,revision:proof.productVersion,directory,receipt:delivery,receiptSHA256:hash(delivery)};
 state.latestPCRevision=record;
 Object.assign(task,{stage:'delivered',status:'complete',delivery:record,remaining:[],limitations,
  nextAction:'PC 启动器修订版 R1 已独立交付。保留原双端 2.1.0 交付记录以及服务器版本。'});
 state.maintenanceSources.push({area:'pc226',paths:[...Object.keys(read(c.nativeSource).sourceBuildInputs),'tools/verify-pc226.cjs','tools/verify-pc226-entry.cjs','tools/test-pc226-shell.cjs','tools/deliver-pc226.cjs','art-source/pc226/README.md',c.nativeSource,taskPath,accept,delivery],verification:'见 art-source/pc226/README.md。PC 原生修订与双端 2.1.0 的来源和交付收据分开保留。'});
 console.log(record);
}
state.nextAction=task.nextAction;state.updatedAt=new Date().toISOString();write(taskPath,task);write(statePath,state);

