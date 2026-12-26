'use strict';
// Only bind results inspected on this local preview. Preserve the untested release cells.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,o)=>fs.writeFileSync(p,JSON.stringify(o,null,2)+'\n');
const file='docs/project-state.json',state=read(file),c=state.candidate,rc=read(c.acceptance),hash=c.fingerprint.runtimeSHA256;
const ctx=W.context(process.cwd(),c),dir='reports/combat255/',out=dir+'b3/';
assert.equal(state.task.id,'COMBAT255');assert.equal(rc.status,'draft');
assert.equal(hash,'974fe51417b0bb8392c201adad9645b750f7e328fe203f80bc60dd0cb60a0f9c');
assert.deepEqual(ctx.fp,rc.fingerprint);assert.equal(rc.cases.length,28);
W.verifyGame(path.resolve(c.game),ctx,{full:true});
for(const [p,h] of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(W.fileHash(p),h,p);
const all={},devices=['pc','mobile-simulated'];
function evidence(p){
 const kind={'.json':'report','.png':'image'}[path.extname(p)];
 assert(kind&&p.startsWith(dir));
 if(kind==='report'){
  const r=read(p);assert.equal(r.runtimeSHA256,hash,p);assert.equal(r.passed,true,p);
  if(r.servedSHA256)assert.equal(r.servedSHA256,hash);
  assert(!r.errors?.length);
 }
 return all[p]??={path:p,sha256:W.fileHash(p),runtimeSHA256:hash,kind};
}
function checkShots(r){
 assert.equal(r.servedSHA256,hash);assert(r.shots.length);
 return r.shots.map(x=>{
  const ev=evidence(path.relative(process.cwd(),x.file).replaceAll('\\','/'));
  assert.equal(ev.sha256,x.sha256,ev.path);return ev;
 });
}
const rules=evidence(out+'rules/report.json'),tests=read(rules.path).tests;
for(const name of ['texas','lee','talent','tower','wisadel','gladiia','duke']){
 const {script,sha256,result}=tests[name];
 assert.equal(W.fileHash(script),sha256,script);assert(result.passed&&!result.inMemory);
 assert.equal(result.runtimeSHA256,hash);
}
assert.equal(tests.tower.result.server.reduce((n,m)=>n+m.opened.length,0),44);
assert(tests.tower.result.oldMapsUnchanged);
const snap=evidence(out+'snapshots.json'),input=evidence(out+'input-b3.json'),net=evidence(out+'network-b3.json');
for(const e of [input,net]){
 const r=read(e.path);
 assert.equal(r.testSHA256,W.fileHash('tools/combat255/inputs.cjs'));
 assert.equal(r.sourceSHA256,c.sourceSHA256);assert.equal(r.coreSHA256,ctx.fp.coreSHA256);
}
assert.equal(read(input.path).networkSHA256,net.sha256);
assert.equal(read(snap.path).scenarios.length,6);
const heroes={},tower={};
for(const [hero,folder,ids] of [
 ['texas2','texas',['1797864320548','1797864353703']],
 ['lee','lee',['1797864300552','1797864330434']],
 ['gladiia','gladiia',['1797864335613','1797864373537']]
]){
 heroes[hero]=ids.map((id,i)=>{
  const ev=evidence(dir+folder+'/'+hash.slice(0,12)+'/'+id+'/report.json'),r=read(ev.path);
  assert.equal(r.device,devices[i]);checkShots(r);return ev;
 });
}
for(const folder of ['tower','tower-input']){
 const ev=evidence(out+folder+'/report.json'),report=read(ev.path);
 assert.equal(report.immediate,folder==='tower-input');
 for(const device of devices){
  const r=report.runs.find(a=>a.device===device);
  assert(r.finish.distance<=1);if(device==='pc')assert(r.commandOffset<.1);
  (tower[device]??=[]).push(ev,...checkShots(r));
 }
}
const notes={
 'texas2':'缄默德克萨斯 Q 基础伤害 75/100/125/150/175，E 85/105/125/145/165，R 落地 175/225/275。修正 Q、E 冷却提示和重复说明。',
 'lee':'老鲤初始生命 640 → 1100，成长 100 → 90，18 级 2340 → 2630。初始攻击 72 → 76，Q 每符基础伤害增加 10。校正耗蓝、冷却说明和 E 指示器。',
 'tower':'两张 5V5 共 44 座塔逐一摧毁，塔位放行寻路和直线判定，保留其余地形、核心及存活塔。复核 1V1、新对局和无事件快照。原有地纹保留。',
 'gladiia':'歌蕾蒂娅「弱肉强食」每领先 1 级增伤 5% → 7%，上限 25% → 35%。同级或落后无增伤，限自身普攻与 Q/E/R 原生伤害。',
 'tower-ground':'修正快速右键沿用上帧位置。电脑与模拟触屏拆塔后可走入塔座，复测方向键、摇杆、停止、绕障及本机联机心跳。'
};
for(const r of rc.cases){
 let ev;
 if(r.category==='rules')ev=[rules,...heroes[r.target]];
 if(r.category==='map'&&['collision-and-paths','old-maps-retained'].includes(r.surface))ev=[rules,snap,...tower[r.device]];
 if(r.category==='input-regression'){
  ev=[input,net];
  if(r.surface==='point-and-click')ev.push(...tower.pc);
  if(r.surface==='touch-direction')ev.push(...tower['mobile-simulated']);
  if(r.surface==='obstacle-routes')ev.push(rules,snap);
 }
 if(!ev)continue;
 r.status='passed';r.evidence=ev;r.note=notes[r.target];
 if(r.device!=='logic')r.environment.renderer='software';
}
rc.limitations=[
 '本地测试使用受控站位和软件渲染。模拟手机未替代安卓真机。本机联机验证了命令、增量、重连与观战，未测公网和多人完整对局平衡。',
 '地图定向检查覆盖塔座和相邻碰撞。未完整复验三路基地出入口、全图遮挡及墙面接缝，保留为未验。'
];
const summary={task:state.task.id,runtimeSHA256:hash,passed:true,scope:'COMBAT255-b3 本地定向复测，非正式发布。',changes:notes,
 checks:{maps:tests.tower.result.server.map(m=>({map:m.map,count:m.count,opened:m.opened.length})),input:read(input.path).assertions.length,
 talent:tests.talent.result.server.delta,texas2:tests.texas.result.server.damage.noItems,lee:tests.lee.result.after.ranks},
 limitations:rc.limitations,evidence:Object.values(all)};
write(out+'review.json',summary);
rc.previewEvidence=evidence(out+'review.json');
W.receiptShape(rc,ctx,{templates:read(state.rules.templates)});
write(c.acceptance,rc);
const paths=fs.readdirSync('tools/combat255').filter(f=>f.endsWith('.cjs')).map(f=>'tools/combat255/'+f);
state.maintenanceSources=state.maintenanceSources.filter(x=>x.area!=='combat255');
state.maintenanceSources.push({area:'combat255',paths:[...paths,c.source,c.inventory,c.acceptance],verification:'COMBAT254-b4 上隔离构建。双核心、电脑与模拟手机浏览器、回环网络定向检查见 COMBAT255-b3 草稿。未覆盖 2.5.2 正式包。'});
state.task.status='complete';state.task.stage='verification';
for(const r of state.task.requirements){r.status='verified';r.result=notes[r.targets[0]];assert(r.result);}
state.task.evidence=[c.acceptance,out+'review.json'];state.task.remaining=rc.limitations;
state.task.nextAction=state.nextAction='从 .local/combat255/b3/启动平衡与拆塔试玩.cmd 进入试玩。后续发布前补验草稿留项及双端宿主，保证服务端与客户端使用相同规则。';
state.updatedAt=new Date().toISOString();write(file,state);
console.log(rc.cases.filter(x=>x.status==='passed').length,'of',rc.cases.length,'passed, evidence files',summary.evidence.length);
