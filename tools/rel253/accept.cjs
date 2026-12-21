'use strict';
// REL253. Validate the final (versioned) build and its local test results, including
// raw screenshot hashes. The two package integrity cells remain open until delivery.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const read=f=>fs.readFileSync(f,'utf8'),load=f=>JSON.parse(read(f)),fmt=x=>JSON.stringify(x,null,2)+'\n';
const stateFile='docs/project-state.json',prior=read(stateFile),s=JSON.parse(prior),{candidate:c,task}=s;
assert.equal(task.id,'REL253');assert.equal(c.version,'2.5.3');assert.equal(c.status,'frozen');
const ctx=W.context(process.cwd(),c),{fp,meta:m}=ctx,rt=fp.runtimeSHA256,checks={},dir='reports/rel253/'+c.tag+'/';
const orig=read(c.acceptance),r=JSON.parse(orig),templates=load(s.rules.templates);
assert.equal(r.status,'draft');assert.deepEqual(r.fingerprint,fp);
assert.equal(m.previousFormal,s.latestNativeDelivery.source);
assert.equal(W.fileHash(m.previousFormal),s.latestNativeDelivery.sourceSHA256);
assert.equal(m.testedSHA256,W.fileHash(m.testedCandidate));assert.equal(load(m.testedCandidate).runtimeSHA256,rt);
assert.equal(m.releaseInput.sourceSHA256,W.fileHash(m.releaseInput.source));
assert.equal(m.releaseInput.inventorySHA256,W.fileHash(m.releaseInput.inventory));
const b=load(m.releaseInput.source);
for(const [f,h]of Object.entries(m.sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
for(const k of ['coreSHA256','embeddedCoreSHA256','mapSHA256','solidsSHA256','assets'])assert.equal(b[k],m[k],k);
assert.deepEqual({...load(m.game+'/lan-config.json'),build:b.build,version:b.version},load(b.game+'/lan-config.json'));
const fromPreview=x=>x.replaceAll(b.capability,m.capability).replaceAll(b.build,m.build).replaceAll("c.version='2.5.2'","c.version='2.5.3'");
assert.equal(W.sha(fromPreview(read(b.game+'/assets/'+b.runtime))),rt);
assert.equal(W.sha(fromPreview(read(b.game+'/lan-server.cjs')).replaceAll('2.5.2 · 平衡与拆塔试玩预览','2.5.3 · 战术交锋')),m.roots['lan-server.cjs'].sha256);
function ref(file,kind,expected){
 const p=path.relative(process.cwd(),file).split(path.sep).join('/');
 assert(p.startsWith(dir),p);const sha256=W.fileHash(p);if(expected)assert.equal(sha256,expected,p);
 return {path:p,kind,sha256,runtimeSHA256:rt};
}
function report(id,file,expected){
 const f=dir+file,o=load(f);assert.equal(o.passed,true,f);assert.equal(o.runtimeSHA256,rt,f);
 if(o.fingerprint)assert.deepEqual(o.fingerprint,fp);
 if(o.servedSHA256)assert.equal(o.servedSHA256,rt);
 assert(!o.errors?.length,f);
 checks[id]=ref(f,'report',expected);return o;
}
function shot(item){assert(item.sha256);return ref(item.path||item.file,'image',item.sha256);}
const pre=report('preflight','native/preflight.json');
assert.equal(pre.sourceSHA256,c.sourceSHA256);assert.equal(pre.previous.sha256,s.latestNativeDelivery.receiptSHA256);
for(const [f,h]of Object.entries(pre.inputs))assert.equal(W.fileHash(f),h,f);
for(const device of ['pc','android']){
 const native=report('native-'+device,'native/'+device+'/native-source.json',pre[device].source.sha256);
 assert.equal(native.sourceSHA256,c.sourceSHA256);
}
const rules=report('rules','rules/report.json'),wis=report('wis','wisdel.json'),snap=report('snap','snapshots.json');
for(const name of ['texas','lee','talent','tower','wisadel','gladiia','duke']){
 const {script,sha256,result}=rules.tests[name];
 assert.equal(W.fileHash(script),sha256,script);
 assert(result.passed&&!result.inMemory&&!result.baselinePatchedInMemory);
 assert.equal(result.runtimeSHA256,rt);
}
assert.equal(rules.tests.tower.result.server.reduce((n,m)=>n+m.opened.length,0),44);
assert(rules.tests.tower.result.oldMapsUnchanged);assert.equal(snap.scenarios.length,6);
assert.equal(wis.script,W.fileHash('tools/rel253/wisdel.cjs'));assert.deepEqual(wis.server,wis.offline);
const input=report('input','input-b1.json'),net=report('network','network-b1.json');
for(const row of [input,net]){
 assert.equal(row.testSHA256,W.fileHash('tools/rel253/test.cjs'));
 assert.equal(row.sourceSHA256,c.sourceSHA256);assert.equal(row.coreSHA256,fp.coreSHA256);
}
assert.equal(input.networkSHA256,checks.network.sha256);assert.equal(input.online.heartbeats,3);assert(input.assertions.length>=73);
const devices=['pc','mobile-simulated'],tower={};
for(const n of ['normal','tower']){
 const o=report(n,n+'/report.json');assert.equal(o.immediate,n==='tower');
 for(const d of devices){
  const row=o.runs.find(y=>y.device===d);assert.equal(row.servedSHA256,rt);assert(row.finish.distance<=1);
  if(d==='pc')assert(row.commandOffset<.1);
  (tower[d]??=[]).push(checks[n],...row.shots.map(shot));
 }
}
const field={},performance={};
for(const [key,folder] of Object.entries({trial:'trial/visual',solo:'trial/solo',stress:'repeat2',regular:'regular'})){
 const row=report(key,folder+'/report.json');assert.equal(row.servedSHA256||row.served,rt);
 assert(row.renderer.includes('RTX 4070 Laptop GPU'));assert.equal(row.harnessSHA256,W.fileHash('tools/rel253/test.cjs'));
 const trial=key==='trial'||key==='solo',bucket=trial?'dukeTrial':'regular';
 (performance[bucket]??=[]).push(checks[key],...row.shots.map(shot));
 if(trial){
  assert.equal(row.data.lost,0);assert.equal(row.data.q.length,2);
  assert(row.data.q[0].status.events.stun&&row.data.q[0].status.nativeAudio.played.q===1);
  assert.equal(row.initial.status.warm,'ready');assert.equal(row.end.fx.nativeAudio.played.q,2);
  if(key==='trial')assert(!row.afterExit.active&&!row.afterExit.fx.active&&!row.afterExit.fx.playing&&!row.afterExit.warm.ownedGpuTextures);
 }else{
  assert(row.combat.hits>0&&row.combat.teams===2);
  for(const t of ['opening','walk','combat']){
   const v=row.stages[t];assert.equal(W.fileHash(v.raw),v.sha256);assert.equal(v.start.bots,9);assert(v.frameMs.p95>0);
  }
  if(key==='stress')assert(!row.afterExit.active&&!row.afterExit.warm.ownedGpuTextures&&!row.afterExit.warm.leases);
 }
}
const map=report('map','map/final/report.json'),fx=report('fx','fx/cases.json');
assert.equal(fx.cases.length,72);assert.equal(map.runs.length,4);
const bp={};
for(const folder of ['pc-1797865467641','mobile-1797865546490']){
 const id='bp-'+folder.split('-')[0],v=report(id,'bp/'+folder+'/report.json');
 assert.equal(v.history.length,16);assert(v.plays.length===1&&v.cooldown>0);assert.equal(v.shots.length,6);
 bp[v.device]=[checks[id],...v.shots.map(shot)];
}
const locations={};
for(const d of devices){
 const ev=locations[d]=[checks.map];
 for(const n of ['forest','arena']){
  const a=map.runs.find(x=>x.name===n&&x.device===d);
  assert.equal(a.servedSHA256,rt);assert.equal(a.errors.length,0);
  for(const k of ['initial','after']){
   assert.equal(a.walk[k].length,12);assert.deepEqual(a.walk[k],map.server[a.id][k]);
  }
  for(const label of ['gate0','gate1','gate2','wall','basewall']){
   const t=a.shots.find(x=>x.spot.label===label);
   assert(t.viewed.walkable&&t.viewed.alive);ev.push(shot(t));
  }
 }
}
const notes={
 occlusion:'两图抽查三路塔旁、基地墙及野区墙边，干员与血条可见，塔名局部重叠。',
 'walls-and-seams':'抽查蓝金墙体、花坛和旧图白栏、岩壁。轮廓连续，观察点未见新增缺口。'
};
const expected=W.requiredCases(r.scope,templates);
assert.deepEqual(r.cases.map(e=>e.id),expected.map(e=>e.id));
r.cases=expected.map(({review,...row})=>{
 const {device:d,target:k,surface:p,category:type}=row;
 const result={...row,environment:{device:d},status:'passed',evidence:[]},ev=result.evidence;
 if(row.phase==='deliver')return {...result,status:'not_run'};
 switch(type){
 case 'platform':
  ev.push(checks.preflight,checks['native-'+k],...bp[k==='pc'?'pc':'mobile-simulated']);break;
 case 'pc-performance':
  result.environment.renderer='hardware';result.environment.gpu='NVIDIA GeForce RTX 4070 Laptop GPU';
  ev.push(...performance[k]);break;
 case 'rules':
  ev.push(checks.rules);
  if(k==='wisadel')ev.push(checks.wis,checks.normal,checks.tower);break;
 case 'input-regression':
  ev.push(checks.input,checks.network);
  if(p==='point-and-click')ev.push(...tower.pc);
  if(p==='touch-direction')ev.push(...tower['mobile-simulated']);
  if(p==='obstacle-routes')ev.push(checks.rules,checks.snap);break;
 case 'map':
  ev.push(checks.rules,checks.map);
  if(p==='collision-and-paths')ev.push(checks.snap,...tower[d]);
  if(p==='three-base-entrances'||review)ev.push(...locations[d].slice(1));
  if(review)result.review={by:'Codex',method:review,note:notes[p]};
  break;
 case 'vfx-audio':{
  const a=fx.cases.find(x=>x.id===row.id);
  assert.equal(a.status,'passed');assert.equal(a.environment.device,d);
  for(const [f,v]of Object.entries(row))assert.equal(a[f],v,f);
  if(review)assert.equal(a.review.method,review);
  return a;
 }
 default:throw new Error(type);
 }
 assert(ev.length);return result;
});
const count=r.cases.filter(t=>t.status==='passed').length;
assert.equal(count,118);assert.equal(r.cases.length,120);
r.status='approved';r.reviewedAt=s.updatedAt=new Date().toISOString();
r.checks=checks;r.limitations=[...fx.limitations,
 '电脑性能为本机 RTX 4070 Laptop 上的浏览器抽样。另保留并发浏览器高负载测量。开局和多人混战仍会出现长帧，不保证最低帧率。',
 '手机为浏览器模拟触屏。未做安卓真机或公网实战。仇白抽查默认主题选人、入队语音事件、部署和技能施放。',
 '地图抽查为三路塔区、基地墙与野墙，塔名偶有重叠。旧竞技场经内置地图恢复入口测试，未重新上架。'
];
r.sourceChecks={previousFormal:m.previousFormal,preview:m.releaseInput,configOnlyVersionChanged:true,unchangedServerAndEmbeddedCores:true};
for(const req of task.requirements)if(req.phase==='package')req.status='verified';
task.stage='package';task.results={tag:c.tag,packageCases:count,receipt:c.acceptance,checks};
task.remaining=['构建双端正式包，核对安装内容、签名及实际宿主入口，交付到桌面项目目录。'];
task.nextAction=s.nextAction=task.remaining[0];
const sourceList=fs.readdirSync('tools/rel253').filter(f=>/\.(cjs|py)$/.test(f)).map(f=>'tools/rel253/'+f);
s.maintenanceSources.push({area:'rel253',paths:[...sourceList,...Object.keys(pre.inputs).filter(f=>f.includes('2530')),'tools/deliver-rel253.cjs','docs/releases/2.5.3-notes.md',c.source,c.inventory,c.acceptance],verification:'基于 COMBAT255-b3 的 2.5.3 双端正式候选。验收见 docs/acceptance/2.5.3.json。'});
W.receiptShape(r,ctx,{templates});
assert.equal(read(stateFile),prior);assert.equal(read(c.acceptance),orig);
for(const e of Object.values(checks))assert.equal(W.fileHash(e.path),e.sha256);
if(process.argv[2]==='--check')console.log('Checked',count,rt);
else{
 assert.equal(process.argv.length,2);
 try{
  fs.writeFileSync(c.acceptance,fmt(r));fs.writeFileSync(stateFile,fmt(s));
  assert.deepEqual(W.gate({root:process.cwd(),phase:'package'}).fingerprint,fp);
  console.log('Approved',count,rt);
 }catch(e){
  if(read(stateFile)===fmt(s))fs.writeFileSync(stateFile,prior);
  if(read(c.acceptance)===fmt(r))fs.writeFileSync(c.acceptance,orig);
  throw e;
 }
}
