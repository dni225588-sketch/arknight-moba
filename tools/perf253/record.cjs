'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(f,o)=>fs.writeFileSync(f,JSON.stringify(o,null,2)+'\n');
const statePath='docs/project-state.json',state=read(statePath),c=state.candidate,tag=c.tag,rc=read(c.acceptance);
assert.equal(state.task.id,'PERF253');assert(c.preview&&!c.formalRelease&&rc.status==='draft');
const paths={},hash=c.fingerprint.runtimeSHA256;
const file=p=>{paths[p]=W.fileHash(p);return p};
const base=read('docs/releases/2.5.2-source.json').runtimeSHA256,baseDir='reports/perf253/';
const pct=(a,k)=>a.slice().sort((x,y)=>x-y)[Math.ceil(k*a.length)-1],round=x=>Math.round(x*10)/10;
const tests=['regular','repeat1','repeat2'];
function get(id,key){
 const f=baseDir+id+'/'+key+'/report.json',r=read(file(f));
 assert(r.passed,f);assert.equal(r.runtimeSHA256,id==='base'?base:hash);assert.equal(r.servedSHA256||r.served,r.runtimeSHA256);
 assert(r.renderer.includes('RTX 4070 Laptop GPU'));assert.equal(r.errors.length,0);
 for(const a of r.shots)assert.equal(paths[file(a.path||a.file)],a.sha256);
 return r;
}
function trial(id,lab){
 const r=get(id,'trial/'+lab),d=r.data;
 assert.equal(d.lost,0);assert.equal(d.q.length,2);assert(d.q[0].status.events.stun&&d.q[0].status.nativeAudio.played.q===1);assert(r.end.fx.nativeAudio.played.q===2);
 if(id===tag){assert.equal(r.initial.status.warm,'ready');assert.equal(r.initial.status.filtered,2);assert(r.initial.status.stun)}
 const stats=(t,u)=>{let list=d.rows.filter(x=>x.t>=t&&x.t<u).map(x=>x.dt);return{n:list.length,p95:round(pct(list,.95)),max:round(Math.max(...list))}};
 const fx=r.afterExit?.fx;
 if(lab==='visual')assert(fx&&!fx.active&&!fx.playing&&!r.afterExit.active&&!r.afterExit.warm.ownedGpuTextures);
 return {lab,firstQ:round(r.peaks[0].dt),secondQ:round(r.peaks[1].dt),longFirst:r.peaks[0].slow,opening:stats(.2,3),walk:stats(3,10),warm:r.initial.status,stunEvents:r.end.fx.events.stun,exit:fx&&{effects:fx.active,playing:fx.playing}};
}
function regular(id){
 const runs=tests.map(k=>{
  const r=get(id,k),result={lab:k,hits:r.combat.hits,attacking:r.combat.attackers};
  for(const [stage,v] of Object.entries(r.stages)){
   assert.equal(paths[file(v.raw)],v.sha256);assert.equal(v.start.bots,9);assert.equal(v.start.map,'sanctuary-forest-185');
   result[stage]={p95:v.frameMs.p95,p99:v.frameMs.p99,max:v.frameMs.max,over33:v.over33,mean:v.frameMs.mean};
  }
  if(r.diagnostics){const w=r.diagnostics.warming;assert(!w.active&&!w.errors.length&&!w.timedOut);result.batch=w.batch253;}
  if(id===tag&&k==='repeat2'){const w=r.afterExit.warm;assert(!r.afterExit.active&&!w.leases&&!w.ownedGpuTextures&&!w.cleanupPending);result.released=true}
  return result;
 });
 const median=Object.fromEntries(['opening','walk','combat'].map(stage=>[stage,Object.fromEntries(Object.keys(runs[0][stage]).map(key=>[key,pct(runs.map(x=>x[stage][key]),.5)]))]));
 const {diagnostics:a}=get(id,'uploads');
 return {runs,median,newTextures:a.fresh.length,projectileUploads:a.uploads.filter(x=>x.id==='special_object_angel2_05').length};
}
const data={trial:{base:['normal','trace','first'].map(k=>trial('base',k)),candidate:['normal','visual'].map(k=>trial(tag,k))},pc:{base:regular('base'),candidate:regular(tag)}};
for(const p of ['base/trial/trace/gpu.json','base/trial/first/first.cpuprofile','base/profile/combat.cpuprofile','base/profile/report.json',tag+'/parity.json'])file(baseDir+p);
const comparison=baseDir+tag+'/comparison.json';
const limits=[
 'Windows Edge 无头硬件渲染，关闭扬声器输出。音频只验证解码、调用和停止计数，未进行主观听测。未测安装包宿主、Android 真机或公网联机。',
 '试炼从正常入口进入。首 Q 观察窗口为事件前 80 ms 至后 1800 ms，含首次施法和命中。基线 normal 与候选 normal 同条件，trace、first 和 visual 分别为额外 GPU、CPU 和截图复查。开局与走动按对局时间 0.2–3 和 3–10 秒记录。',
 '5V5 为快速演习入口，固定阵容、出生区走动，随后测试夹具将十名干员集中到中路交战 8 秒。各三轮取中位数，AI 时序与命中量会波动。额外的贴图跟踪轮不参与性能中位数。团战仍有长帧，无法据此保证固定帧率。',
 '资源检查覆盖退出后的特效、音源和预热资源计数，未做长时间多局显存压力测试。'
];
write(comparison,{task:'PERF253',base,runtimeSHA256:hash,renderer:get(tag,'regular').renderer,data,limits,proof:paths});
const evidence=(p,kind='report')=>({kind,path:p,sha256:W.fileHash(p),runtimeSHA256:hash});
const rr=get(tag,'regular');
for(const item of rc.cases){
 const trialCase=item.target==='dukeTrial';
 const files=trialCase?['trial/normal','trial/visual']:tests;
 item.status='passed';item.environment={device:'pc-hardware',renderer:'hardware',gpu:rr.renderer,browser:rr.browser};
 item.evidence=[evidence(comparison),...files.map(n=>evidence(baseDir+tag+'/'+n+'/report.json'))];
 if(item.surface==='first-use-effects')item.evidence.push(evidence(baseDir+tag+'/'+(trialCase?'trial/visual/q0.png':'regular/combat.png'),'image'),evidence(baseDir+tag+'/parity.json'));
}
rc.limitations=limits;rc.measurements=data;rc.observation='核对血雾画面、普攻命中、伤害与眩晕事件、5V5 状态栏和特效。仅记录性能采样及对应退场检查，不作为正式发布审批。';
write(c.acceptance,rc);
state.updatedAt=new Date().toISOString();
const t=state.task;t.summary='2.5.2 性能优化试玩预览。试炼预热 Q 血雾、眩晕与召唤，缓存 Q 音频，优化 HUD、粒子数据与首战贴图。';
t.stage='verification';t.status='complete';t.remaining=['高负载 5V5 仍存在长帧，继续观察不同阵容与长局。','正式宿主、移动端和公网未验证，本轮未发包。'];
t.result={preview:true,launcher:'.local/perf253/'+tag+'/启动性能优化试玩.cmd',comparison,sha256:W.fileHash(comparison),acceptance:c.acceptance,acceptanceSHA256:W.fileHash(c.acceptance),trialMs:[data.trial.base[0].firstQ,data.trial.candidate[0].firstQ],combatMs:[data.pc.base.median.combat,data.pc.candidate.median.combat]};
for(const r of t.requirements)r.status='complete';
state.nextAction=t.nextAction='保留 2.5.2 正式交付。下一次优化重点测 5V5 极端长帧及完整宿主。后续发包须从本次性能候选继续，按新正式指纹验收。';
write(statePath,state);
console.log(data.trial.candidate.map(x=>[x.firstQ,x.secondQ]),data.pc.base.median,data.pc.candidate.median);
