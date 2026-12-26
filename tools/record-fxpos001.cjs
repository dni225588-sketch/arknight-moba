'use strict';
// Record this diagnostic separately from the delivered package acceptance.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),W=require('./workflow.cjs');const root=path.resolve(__dirname,'..');process.chdir(root);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const stateFile='docs/project-state.json',state=read(stateFile),delivery=read('docs/releases/2.0.7-preview.json'),c=state.candidate;
assert.equal(c.source,'docs/releases/HEX-009-b2-source.json');assert.equal(state.task.id,'FX-POS-001');const cx=W.context(root,c),fp=cx.fp,meta=cx.meta;
assert.deepEqual(fp,delivery.testedSourceFingerprint);assert.equal(W.fileHash(path.join(c.game,'assets',meta.runtime)),fp.runtimeSHA256);assert.equal(W.fileHash(path.join(c.game,'lan-core.cjs')),fp.coreSHA256);
const dir='reports/fx-pos-001/',source=read(dir+'roster-events.json'),hex=read(dir+'hex/turn.json'),ranged=read(dir+'ranged/position-review.json'),tal=read(dir+'talulah-gpu/anchors.json'),melee=read(dir+'melee/report.json');for(const x of [source,hex,ranged,melee,...tal])assert.equal(x.runtimeSHA256,fp.runtimeSHA256);
const proofs=new Map(),bind=f=>{const h=W.fileHash(f);proofs.set(f,h);return h;},checked=(f,h)=>assert.equal(bind(f),h,f);
for(const d of tal){const p=dir+d.d+'/';checked(p+'report.json',d.evidenceHash);const raw=read(p+'report.json');for(const a of raw.attacks)if(a.screenshot)checked(p+a.label+'.png',a.screenshot);}
for(const v of Object.values(ranged.heroes)){assert(v.accepted);assert.equal(v.hit.errorXZ,0);for(const e of v.evidence)checked(e.file,e.sha256);}
assert.equal(melee.collectionComplete, true);
const meleeCases = new Set();
for (const sample of melee.runs) {
  assert.equal(sample.usesActiveSession, true);
  assert.equal(sample.matchResult, null);
  assert.equal(sample.directionMatched, true);
  assert.equal(sample.hitEventErrorXZ, 0);
  assert.equal(sample.visibleTargetRootErrorXZ, 0);
  const frame = sample.representativeFrame;
  checked(dir + 'melee/' + frame.file, frame.sha256);
  meleeCases.add(sample.hero + '/' + sample.screenSide);
}
for (const expected of ['chen/left', 'chen/right', 'bagpipe/left', 'bagpipe/right']) {
  assert(meleeCases.has(expected), 'Missing melee sample ' + expected);
}
for (const name of ['trace-bagpipe.json', 'trace-chen.json', 'review.jpg']) {
  bind(dir + 'melee/' + name);
}
if(melee.raw)checked(dir+'melee/'+melee.raw.file,melee.raw.sha256);
const swordSummaryPath = dir + 'melee/theresis-summary.json';
bind(swordSummaryPath);
const swordSummary = read(swordSummaryPath);
assert.equal(swordSummary.runtimeSHA256, fp.runtimeSHA256);
checked(dir + 'melee/' + swordSummary.source, swordSummary.sourceSHA256);
assert.deepEqual(swordSummary.rows.map(row => row.side).sort(), [-1, 1]);
for (const row of swordSummary.rows) {
  assert(row.allFramesActive);
  assert.equal(row.worldXZError, 0);
  assert.equal(row.direction, row.side);
  checked(dir + 'melee/' + row.screenshot.file, row.screenshot.sha256);
}
for(const file of ['roster-events.json','hex/turn.json','hex/turn.png','ranged/position-review.json','ranged/observed/report.json','ranged/index.html','talulah-gpu/anchors.json','talulah-gpu/compare.html','melee/report.json'])bind(dir+file);
for(const file of [state.task.sourceBaseline,'docs/diagnostics/FX-POS-001.md','tools/audit-fxpos001-events.cjs','tools/audit-fxpos001-hex-turn.cjs'])bind(file);
for(const e of Object.values(source.engines)){assert.equal(e.measured,140);assert.equal(e.nonzero.length,0);assert(e.cases.every(r=>r.accepted));assert(e.hex.length===14&&e.hex.every(h=>h.impactError===0&&h.events.some(v=>v.kind==='projectileHit'&&v.eventXY?.every((x,i)=>x===v.targetPose[i]))));}
assert(hex.passed&&hex.spriteRotationChangeDeg===0);
const receipt='docs/diagnostics/FX-POS-001.json';save(receipt,{id:'FX-POS-001',kind:'diagnostic',auditComplete:true,visualAcceptance:false,version:meta.version,fingerprint:fp,source:c.source,delivery:'docs/releases/2.0.7-preview.json',output:'docs/diagnostics/FX-POS-001.md',sample:{operators:source.testedHeroes,excluded:source.excluded,eventsPerEngine:140,movingPerEngine:source.engines.server.cases.filter(x=>x.moved).length,hexAmmoItems:14,meleeScreenCases:melee.runs.map(r=>({hero:r.hero,screenSide:r.screenSide,hitEventErrorXZ:r.hitEventErrorXZ,hitRootErrorXZ:r.visibleTargetRootErrorXZ}))},issues:['塔露拉前摇开Q首刀的剑骨挂点与动作不匹配；软件低帧另见预设锚点短暂错位','提丰与艾雅法拉的独立弹体起点偏离武器上的闪光，新约能天使为近发射帧样本','EP04直飞弩矢贴图旋转未随目标转向'],limits:'输出为诊断。截图为受控桌面抽样；未测手机真机、WAN、音频、全干员所有形态的视觉效果。',evidence:[...proofs].map(([file,sha256])=>({file,sha256}))});
state.updatedAt=new Date().toISOString();state.task.status='complete';state.task.stage='diagnosed';state.task.remaining=[];state.task.evidence=receipt;state.task.evidenceSHA256=W.fileHash(receipt);state.task.nextAction='优先修复塔露拉前摇开Q和远程弹体出手挂点；对照本轮相同攻击帧回归，再验证替换弩矢的转向。';state.nextAction=state.task.nextAction;
if(!state.openIssues.some(x=>x.id==='FX-POS-001'))state.openIssues.push({id:'FX-POS-001',priority:'P2',status:'reproduced',summary:'普攻命中位置正确，塔露拉刀光、部分远程出手与一款替换弹朝向有可复现视觉偏差。',evidence:receipt});
save(stateFile,state);console.log(receipt,proofs.size,'hashed files');
