'use strict';
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict'),W=require('./workflow.cjs'),root=path.resolve(__dirname,'..');process.chdir(root);
const stateFile='docs/project-state.json',read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),s=read(stateFile),c=s.candidate,r=read(c.acceptance),rt=c.fingerprint.runtimeSHA256,ctx=W.context(root,c),templates=read(s.rules.templates);
a.equal(c.tag,'b21');a.equal(s.task.id,'DEV-236');a(c.formalRelease&&!c.preview);a.equal(c.version,'2.1.2');
for(const [f,h] of Object.entries(ctx.meta.sourceBuildInputs))a.equal(W.fileHash(f),h,f);
const item=(p,kind='report',h=W.fileHash(p))=>{
 a.equal(W.fileHash(p),h,p);
 if(kind==='report'){
  const v=read(p);a.equal(v.passed,true,p);a.equal(v.runtimeSHA256,rt,p);
 }
 return {path:p,sha256:h,kind,runtimeSHA256:rt};
};
const qr=item('reports/DEV-236/qr-b21.json','report','f50a6a3051635bb4014fc85e289add8acfb02a27ec691c5fb9bef5ea5a0b6078'),q=read(qr.path);
const ui=item('reports/dev236/b21/settings/1797684173900/report.json','report','d57dc061a5b85101b3a149db99aadd1aa20876441973f2214dd459977ea31c9f'),u=read(ui.path);
a.equal(u.harnessSHA256,W.fileHash('tools/test-dev236-ui.cjs'));a.equal(u.errors.length,0);a.equal(u.shots.length,24);
a.equal(q.cases.length,16);a.deepEqual(q.fingerprint,c.fingerprint);a.deepEqual(u.fingerprint,c.fingerprint);
const old=item('reports/duke234/unlock-b21/1797684203216/report.json'),trial=read(old.path);
a.equal(trial.edge.reopened.unlocked,true);a.equal(trial.edge.reopened.matchId,trial.edge.victory.completion.matchId);
const native=require('./native2120-profile.cjs').locate(c).profile.reports,pre=item(native+'/preflight.json'),p=read(pre.path);
a.deepEqual(p.fingerprint,c.fingerprint);a.equal(p.sourceSHA256,c.sourceSHA256);a.equal(p.builtPackages,false);
const scope=W.requiredCases(r.scope,templates);
r.cases=scope.map(({review,...t})=>{
 const row={...t,status:'passed',environment:{device:t.device},evidence:[]};
 if(t.phase==='deliver')return {...row,status:'not_run'};
 if(t.category==='rules'||t.category==='vfx-audio'){
  const v=q.cases.find(i=>i.id===t.id);a.equal(v.status,'passed');
  for(const e of v.evidence)a.equal(W.fileHash(e.path),e.sha256,e.path);
  return {...v,evidence:[...v.evidence,qr]};
 }
 if(t.category==='platform'){
  const ref=p[t.target].source;
  row.evidence=[pre,item(ref.path,'report',ref.sha256)];return row;
 }
 a.equal(t.category,'ui-layout');
 const pics=u.shots.filter(k=>k.theme===t.theme&&k.device===t.device);
 a.equal(pics.length,3);
 row.environment.mode=t.device==='pc'?'Edge 电脑键盘、鼠标':'Edge 横屏模拟触控';
 row.evidence=[ui,old,...pics.map(k=>item(k.path,'image',k.sha256))];
 if(review)row.review={method:review,by:'Codex',note:t.surface==='normal-entry'?'常规设置首行显示开发模式。开关前后，两个角色的可选状态、开关文字与试炼记录一致。':'审看开关两种状态及角色选择页。按钮和提示同栏可读，点击点可达，无裁切或相邻控件重叠。'};
 return row;
});
a.equal(r.cases.length,38);
r.checks={qr,ui,old,pre};r.reviewedAt=s.updatedAt=new Date().toISOString();r.status='approved';
r.limitations=['手机采用 Edge 横屏触控模拟和安卓包资源校验，未做安卓真机或硬件性能验收。','联机为本机回环，未更新云服，未做公网验收。','特效从正常入口进入后固定目标布阵，声音按播放时间、增益及实测音频缓冲重放。试炼回归以正常伤害函数加速建筑摧毁。'];
W.receiptShape(r,ctx,{templates});
for(const t of s.task.requirements)if(t.phase!=='deliver')t.status='verified';
s.task.stage='package';s.task.remaining=['核验并交付正式双包与游戏源码。'];s.task.results={packageCases:36,receipt:c.acceptance,checks:r.checks,decisions:['开发模式默认关闭，本机持久化并可撤销，独立于试炼存档。','保留 BOSS-235 Q/R 全部改动。']};
s.nextAction=s.task.nextAction='通过正式包门禁后，生成 2.1.2 双包，核验真实入口与解锁，再按交付门禁交付。';
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n');
save(c.acceptance,r);save(stateFile,s);console.log('package cases verified',r.cases.filter(i=>i.status==='passed').length);
