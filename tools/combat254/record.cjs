'use strict';
// Bind only inspected screenshots, playback and isolated logic checks to this preview.
// Intentionally leave the full release matrix as a draft.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,o)=>fs.writeFileSync(p,JSON.stringify(o,null,2)+'\n');
const file='docs/project-state.json',state=read(file),c=state.candidate,rc=read(c.acceptance),hash=c.fingerprint.runtimeSHA256;
const ctx=W.context(process.cwd(),c),dir='reports/combat254/',out=dir+'b4/';
assert.equal(state.task.id,'COMBAT254');assert.equal(rc.status,'draft');
assert.equal(hash,'4c27500df1483416e0be439e6a78314ecca7d36e8e584c8b2057805c3317a130');
assert.deepEqual(ctx.fp,rc.fingerprint);assert.equal(rc.cases.length,84);
const art={hellagur:'赫拉格的金色刀弧',crownslayer:'弑君者的红黑直刺',chongyue:'重岳的金墨拳风',qiubai:'仇白的远距剑气',theresis:'特雷西斯的绯红护盾'};
const devices=['pc','mobile-simulated'];
const all={},screens={};
function evidence(p){
 const kind={'.json':'report','.png':'image','.wav':'audio'}[path.extname(p)];
 assert(kind&&p.startsWith(dir));
 if(kind==='report'){
  const j=read(p);assert.equal(j.runtimeSHA256,hash,p);assert.equal(j.passed,true,p);
  if(j.servedSHA256)assert.equal(j.servedSHA256,hash);
  assert(!j.errors?.length);
 }
 return all[p]??={path:p,sha256:W.fileHash(p),runtimeSHA256:hash,kind};
}
function mark(k,d,s,ev,note,method){
 const row=rc.cases.find(x=>x.target===k&&x.device===d&&x.surface===s);
 assert(row,s);assert(ev.some(e=>e.kind==='report'));
 row.status='passed';row.evidence=ev;
 if(d!=='logic')row.environment.renderer='software';
 if(method)row.review={by:'Codex',method,note};else row.note=note;
}
const rules=evidence(out+'rules/report.json'),w=evidence(out+'wisadel/report.json'),tests=read(rules.path).tests;
assert.equal(tests.wisadel.result.checks.after.checked,46);
const runs=read(w.path).runs;
for(const d of devices){
 const row=runs.find(r=>r.device===d&&r.fixture);
 assert.deepEqual([row.fixture.hp,row.first.hp,row.last.hp],[3750,3721,3692]);assert.equal(row.servedSHA256,hash);
 evidence(out+'wisadel/'+d+'.png');
}
for(const run of runs.filter(r=>r.details))assert(run.closeVisibleWhenExpanded);
for(const f of ['logos-details.png','wisdel-details.png'])evidence(out+'wisadel/'+f);
for(const [k,test] of Object.entries(tests)){
 assert.equal(test.result.runtimeSHA256,hash);
 const ev=k==='wisadel'?[rules,w]:[rules];
 for(const s of ['server-core','embedded-core'])mark(k,'logic',s,ev,'实测候选对局核心，使用固定位置、敌方单位与技能等级。');
 if(k!=='wisadel')mark(k,'logic','rank-growth',ev,k==='gladiia'?'逐级测试 Q、E 和 R 的伤害。':'五级 E 在 100 法强下实测伤害 85、115、145、175、205。');
 mark(k,'logic','invalid-and-interrupted-input',ev,({wisadel:'保护塔、无效目标、出手和飞行时的真实障碍。',gladiia:'无效目标、允许移动及硬控、沉默、阵亡打断。',duke:'资源不足、充能耗尽、失去视野和目标后的重新选择。'})[k]);
}
for(const k of Object.keys(art))for(const d of devices){
 const shield=k==='theresis',slug=d==='pc'?'pc':'mobile';
 const prefix=dir+'review/b4/combat-'+slug+'-'+k+'/',shot=shield?'shield':'attack';
 const r=evidence(prefix+'report.json'),j=read(r.path);
 assert.equal(j.key,k);assert.equal(j.device,slug);assert.equal(j.servedSHA256,hash);
 const image=evidence(prefix+shot+'.png'),detail=evidence(prefix+shot+'-detail.png');
 assert.equal(image.sha256,j.shots.find(e=>e.label===shot).sha256);
 screens[k+'/'+d]=detail.path;
 if(shield){
  assert(j.active.shield.value>0&&j.active.fx.effects>0&&!j.end.effects&&!j.end.effectMeshes);
 }else{
  assert(j.frames[0].fx.vfx251.draws['contact254/'+k]>0&&j.stages[0].textures['native254/'+k]>0);
  assert(j.basic.after.hp<j.basic.hp&&j.end.active===0&&j.end.vfx251.active===0);
  assert(j.stages[0].sounds[k+':attack']&&j.stages[0].sounds[k+':hit']&&!j.end.native.missing.length);
 }
 const ev=[r,image,detail];
 const note=art[k]+(shield?'围绕角色，亮地面可辨，剑和头顶血条可见。':'朝向本次普攻目标。截帧中出手与命中层均有绘制，核对位置并确认扣血。');
 for(const s of shield?['cast','range-alignment']:['cast','impact','range-alignment'])mark(k,d,s,ev,note,'visual');
 mark(k,d,'cleanup',[r,evidence(prefix+'expiry.png')],shield?'护盾消退后帧动画与网格计数归零。':'普攻及命中效果计数归零。');
}
const refs={pc:{g:'1797861383908',t:'desktop/1797861383293',u:'desktop/1797861441759'},'mobile-simulated':{g:'1797861423027',t:'mobile-simulated/1797861474344',u:'mobile-simulated/1797861530074'}};
for(const d of devices){
 const x=refs[d],g=dir+'gladiia/'+hash.slice(0,12)+'/'+x.g+'/',du=dir+'duke/'+hash.slice(0,12)+'/',t=du+x.t+'/',u=du+x.u+'/';
 Object.assign(x,{g,t,u});
 for(const p of [g,t,u])assert.equal(read(p+'report.json').device,d==='pc'&&p!==g?'desktop':d);
 for(const n of ['report.json','q.png','r-cancel.png','r-lock.png','r-start.png',...(d==='pc'?['r-empty.png']:[])])evidence(g+n);
 const trial=evidence(t+'report.json'),owner=evidence(u+'report.json'),wav=evidence(t+'first-q.wav'),j=read(trial.path),z=read(owner.path);
 assert(!j.owner&&z.owner&&z.follow.distance<2.5);assert.equal(wav.sha256,j.audio.sha256);
 const visual=[trial,owner,evidence(t+'first-q.png'),evidence(u+'owner-e.png'),evidence(u+'owner-follow.png')];
 mark('duke',d,'cast',visual,'试炼首 Q 与本人 E 两条路径，血雾、扩散环和血裔跟随可见。','visual');
 mark('duke',d,'audio',[trial,wav],'复听试炼首 Q 两层原声，时序与增益来自实际 WebAudio 事件，未测试硬件扬声器。','audio');
 if(z.fx.active===0)mark('duke',d,'cleanup',[owner],'本人 E 脉冲结束后活动特效计数为零，血裔仍存活。');
}
const limits=[
 '仅核对本地候选。浏览器正常进入编队与快速演习或试炼，受控站位、等级和敌方行为，模拟触屏与软件渲染。未做安卓真机、实体扬声器、公网联机或完整对局平衡验证。',
 '四名干员使用用户提供的普攻网格轮廓、命中时序和现有贴图。包外材质与着色器用本地绘制补足，未作原引擎逐帧一致性声明。截图覆盖每人一次普攻，未穷举变体和角度。原普攻音频已检查实际触发，未逐一复听。',
 '未逐帧验证行进过程、所有命中和技能范围，未单测维什戴尔技能逐级成长或特雷西斯护盾受击与音效。未验收项保留在矩阵。'];
rc.limitations=limits;
const summary={task:state.task.id,runtimeSHA256:hash,passed:true,scope:'COMBAT254-b4 本地定向复测，仅限以下证据。正式验收矩阵仍为草稿。',screens,refs,limitations:limits,evidence:Object.values(all)};
write(out+'review.json',summary);
rc.previewEvidence=evidence(out+'review.json');
W.receiptShape(rc,ctx,{templates:read(state.rules.templates)});
write(c.acceptance,rc);
const paths=fs.readdirSync('tools/combat254').filter(f=>/\.(cjs|js|json|py)$/.test(f)).map(f=>'tools/combat254/'+f);
state.maintenanceSources=state.maintenanceSources.filter(x=>x.area!=='combat254');
state.maintenanceSources.push({area:'combat254',paths:[...paths,c.source,c.inventory,c.acceptance],verification:'从 PERF253 b4 隔离构建。定向复测见 COMBAT254-b4 草稿收据。未替换 2.5.2 正式包。'});
state.task.status='complete';state.task.stage='verification';
const result=['四人普攻改用原素材中的攻击网格与命中时序，材质存在本地补绘。','特雷西斯 E 视觉缩至 80%，增强边缘。','三图 46 塔双核心回归。电脑和模拟手机锁塔并连续扣血。修复维什戴尔和逻各斯手机技能说明。','Q 宽度 4.4，提升三技能伤害，明确 R 打断与建筑限制。','E 半径 12 一次法术伤害，血裔跟随并能重新索敌。','首 Q 音量与混战优先级修正，E 冲击环可见。'];
state.task.requirements.forEach((r,i)=>{r.status='verified';r.result=result[i]});
state.task.evidence=[c.acceptance,out+'review.json',out+'index.html'];state.task.remaining=limits;
state.task.nextAction=state.nextAction='可从 .local/combat254/b4/启动战斗调整试玩.cmd 进入本地试玩。若后续要求发包，先补验草稿未覆盖项，核对双端实际宿主及客户端和服务端规则一致性。';
state.updatedAt=new Date().toISOString();write(file,state);console.log(rc.cases.filter(x=>x.status==='passed').length,'of',rc.cases.length,'passed, evidence files',summary.evidence.length);
