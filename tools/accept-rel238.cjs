'use strict';
// REL-238. Bind final evidence rather than borrowing the b24 presentation review.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..');
process.chdir(root);
const stateFile='docs/project-state.json',read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const state=read(stateFile),c=state.candidate,r=read(c.acceptance),ctx=W.context(root,c);
assert.equal(state.task.id,'REL-238');
assert.equal(c.version,'2.4.9');assert.equal(c.tag,'b25');
assert(c.formalRelease&&!c.preview&&c.status==='frozen');
const hash=W.fileHash,rt=ctx.fp.runtimeSHA256,templates=read(state.rules.templates);
for(const [f,h] of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(hash(f),h,f);
const item=(p,kind='report',sha256=hash(p))=>{
 assert.equal(hash(p),sha256,p);
 if(kind==='report'){
  const t=read(p);assert.equal(t.passed,true,p);assert.equal(t.runtimeSHA256,rt,p);
  if(t.fingerprint)assert.deepEqual(t.fingerprint,ctx.fp,p);
 }
 return {path:p,kind,sha256,runtimeSHA256:rt};
};
const native=require('./native2490-profile.cjs').locate(c).profile.reports;
const pre=item(native+'/preflight.json'),prep=read(pre.path);
assert.equal(prep.builtPackages,false);assert.equal(prep.sourceSHA256,c.sourceSHA256);
const core=item('reports/duke235/core-b25.json'),shot=item('reports/duke234/shot-b25.json');
const ui=item('reports/dev236/b25/settings/1797771575731/report.json');
const unlock=item('reports/duke234/unlock-b25/1797771534244/report.json');
const dirs={pc:'reports/rel238/b25/visual-pc/1797771528083/','mobile-simulated':'reports/rel238/b25/visual-mobile/1797771528109/'};
const reviewPath='reports/rel238/b25/qa-review.json';assert.equal(hash(reviewPath),'6fdbd2c4d51999d9d7e8115f8bf9140d5cf22a86d8bb057646b3295568533fff');assert.equal(read(reviewPath).runtimeSHA256,rt);
const checks={pre,core,shot,ui,unlock,review:{path:reviewPath,sha256:hash(reviewPath)}};
const notes={
 cast:'编队后进入部署。初始 0/0/0，加 Q 后 1/0/0。Q 两次控制反馈与 E 转化、R 前摇清晰。',
 travel:'普攻黑红细线从手边飞向目标，无额外白球。血裔回流和血柱有移动与消退层次，海克斯替换另验。',
 impact:'坏血与血刺命中可见，E 从两个血珀处转化，R 穿过三兵止于玛恩纳并分别召唤。支配后恢复原模型与技能。',
 'range-alignment':'Q 能透出脚下地纹，E 转化位置和血柱命中点吻合。双核另验 R 射程及 11 个目标各召唤一只。',
 audio:'复听浏览器播放的短音缓冲按触发时间和增益重放的音轨。普攻、控制、召唤、血柱和回归可辨，无削波。'};
const images={cast:['roster','deployment','opening','learned-q','q-contact','q-residence','e-ready','e-cast','r-ready','r-charge'],
 travel:['attack-flight','e-cast','e-drain','r-charge','r-hit'],
 impact:['attack-hit','bad-blood','e-amber','e-spawn','r-hit','r-spawn'],
 'range-alignment':['q-aim','q-contact','e-cast','e-spawn','r-aim','r-hit'],
 cleanup:['returned','cleanup'],audio:[]};
for(const [device,dir]of Object.entries(dirs)){
 const doc=checks[device]=item(dir+'report.json'),t=read(doc.path);
 assert.equal(t.releaseInfo.sourceSHA256,ctx.meta.testedSHA256);
 assert.equal(t.harnessSHA256,hash('tools/test-rel238-visual.cjs'));
 assert.equal(t.servedSHA256,rt);assert.equal(t.shots.length,23);assert.equal(t.errors.length,0);
 assert.equal(t.audio.clipped,0);assert(t.audio.peak>0);
 assert.equal(t.skills.find(s=>s.label==='possess').hero,'mlynar');
 assert.equal(t.skills.at(-1).hero,'duke234');
 for(const k of t.skills)assert.deepEqual(k.match,k.display);
 const tail=t.checks.at(-1);assert.equal(tail.fx.active,0);assert.equal(tail.fx.playing,0);
}
r.cases=W.requiredCases(r.scope,templates).map(({review,...t})=>{
 const row={...t,environment:{device:t.device},status:'passed',evidence:[]};
 if(t.phase==='deliver')return {...row,status:'not_run'};
 if(t.category==='platform'){
  const v=prep[t.target].source;row.evidence=[pre,item(v.path,'report',v.sha256)];return row;
 }
 assert.equal(t.category,'vfx-audio');
 const q=checks[t.device],test=read(q.path),dir=dirs[t.device];
 row.environment.mode=t.device==='pc'?'Edge 电脑，1440×900':'Edge 模拟触屏，940×440';
 row.evidence=[q,core];
 for(const name of images[t.surface]){
  const f=test.shots.find(s=>s.path===dir+name+'.png');assert(f,name);row.evidence.push(item(f.path,'image',f.sha256));
 }
 if(t.surface==='audio')row.evidence.push(item(test.audio.path,'audio',test.audio.sha256));
 if(t.surface==='travel')row.evidence.push(shot);
 if(t.surface==='cast')row.evidence.push(ui,unlock);
 if(review)row.review={method:review,by:'Codex',note:notes[t.surface]+(t.device!=='pc'&&t.surface==='range-alignment'?' 右向拉满时 R 键遮住一小段远端指示线。':'')};
 return row;
});
assert.equal(r.cases.length,16);assert.equal(r.cases.filter(t=>t.status==='passed').length,14);
r.reviewedAt=state.updatedAt=new Date().toISOString();r.status='approved';r.checks=checks;
r.limitations=['使用 Edge 模拟横屏触摸，未做安卓真机、扬声器、硬件性能或公网验收。未更新云服。','血魔大君特效从正常入口进入后固定阵容和站位。音轨按实际触发时间和增益重放。','横屏向右拉满时 R 键会挡住指示线末端，首杀同时击中多目标时飘字较密。'];
W.receiptShape(r,ctx,{templates});
for(const req of state.task.requirements)if(req.phase==='package')req.status='verified';
state.task.stage='package';state.task.remaining=['构建与验证正式双端包、游戏源码并交付。'];
state.task.results={tag:c.tag,packageCases:14,receipt:c.acceptance,checks,decisions:['从 2.1.2 跳至 2.4.9，合入 FX-237 b24。战斗逻辑保持不变。']};
state.nextAction=state.task.nextAction=state.task.remaining[0];
const write=(p,d)=>fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');
write(c.acceptance,r);write(stateFile,state);
console.log(rt,r.cases.filter(t=>t.status==='passed').length);
