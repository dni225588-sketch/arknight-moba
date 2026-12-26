'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const S=require('./release-skadi210.cjs'),W=require('./workflow.cjs');
const s=S.read(S.stateFile),c=s.candidate,dir=S.reports;
assert.equal(s.task.id,S.id);assert.equal(c.source,S.source);
const ctx=W.context(S.root,c),runtime=ctx.fp.runtimeSHA256;
const receipt=S.read(c.acceptance);
function evidence(file,kind='report',sha){
  const f=file.replaceAll('\\','/');assert(f.startsWith(dir+'/'),f);
  const actual=S.hash(f);if(sha)assert.equal(actual,sha);
  return {path:f,sha256:actual,kind,runtimeSHA256:runtime};
}
function report(f){
  const e=evidence(dir+'/'+f),r=S.read(e.path);
  assert.equal(r.passed,true,e.path);assert.equal(r.runtimeSHA256,runtime,e.path);
  return {e,r};
}
const photo=(row)=>{assert(row?.file,'Missing screenshot');return evidence(row.file,'image',row.sha256);};
const native={pc:report('pc/native-source.json'),android:report('android/native-source.json')};
const core=report('rules.json'),ranks=report('ranks.json'),network=report('network.json');
const rankHud=report('rank-hud/rank-hud.json');
const pc=report('client/client-battle.json'),mobile=report('touch/touch.json');
const presentation={pc:report('presentation/pc/report.json'),'mobile-simulated':report('presentation/mobile/report.json')},visual=report('visual-review.json');
const artViews={'select-avatar':'roster','detail-avatar':'detail','bp-seat':'bp-seat','lobby-avatar':'lobby','minimap':'minimap','bp-background':'bp','deployment':'deployment','original-chibi':'battle','skill-icons':'hud','bindings':'hud'};
assert.equal(core.r.cores.server.sha256,ctx.fp.coreSHA256);assert.equal(core.r.cores.offline.sha256,ctx.meta.embeddedCoreSHA256);
assert.equal(network.r.sourceSHA256,c.sourceSHA256);assert.equal(network.r.capability,ctx.fp.capability);
for(const row of receipt.cases){
  if(row.phase==='deliver')continue;
  const {category,surface,device,theme}=row;
  const method=row.review?.method||row.review;
  row.status='passed';row.environment={device};row.evidence=[];
  const reviewed=note=>{row.review={by:'Codex',method,note};};
  if(category==='rules'){row.evidence=[core.e,ranks.e];if(surface==='rank-growth')row.evidence.push(rankHud.e);continue;}
  if(category==='network'){row.evidence=[network.e];if(surface==='control-expiry')row.evidence.push(core.e);continue;}
  if(category==='platform'){row.evidence=[native[row.target].e,report('assembly.json').e];continue;}
  row.environment.renderer='software';row.environment.browser='Microsoft Edge / SwiftShader';
  if(category==='operator'){
    const {e,r}=presentation[device];row.evidence.push(e);
    if(surface==='selection-voice'){
      assert(r.voices.some(v=>v.theme===theme&&v.duration>0&&v.activeAtSelection===1));assert.equal(r.voiceActiveAfterExit,0);
      reviewed('正常改选后选人语音播放一次，退出选人后停止。浏览器音频记录。');continue;
    }
    const shot=r.visual.find(v=>v.view===artViews[surface]&&v.theme===theme);
    row.evidence.push(photo(shot));
    if(surface==='bindings')row.evidence.push(device==='pc'?pc.e:mobile.e);
    else {row.evidence.push(visual.e);reviewed('核对正式版实际截图，'+visual.r.views[artViews[surface]]);}
    continue;
  }
  assert.equal(category,'vfx-audio');
  const touch=device==='mobile-simulated',d=touch?mobile:pc,shots=[...d.r.screenshots,...(d.r.screenshot?[d.r.screenshot]:[])];
  row.evidence=[d.e];
  if(surface==='audio'){assert(d.r.audio.played.length);reviewed('实际解码、播放触发与错误列表核对。');continue;}
  if(surface==='cleanup'){row.evidence.push(network.e);continue;}
  const pattern=surface==='cast'?(touch?/touch-q/:/channel/):surface==='travel'?(touch?/touch-r/:/channel/):surface==='impact'?(touch?/touch-e\.png/:/e-contact/):/e-aim/;
  row.evidence.push(photo(shots.find(v=>pattern.test(v.file))),core.e,visual.e);
  reviewed(visual.r.combat[surface]);
}
for(const r of s.task.requirements)if(r.phase!=='deliver')r.status='verified';
receipt.status='approved';receipt.approvedAt=new Date().toISOString();receipt.limitations=['主要视觉检查使用 Edge 软件渲染、电脑与横屏触控模拟。本机 HTTP/SSE 测试不覆盖公网时延。物理设备及原生宿主结果以交付收据为准。'];
s.task.stage='package_ready';s.task.remaining=['构建原生 PC、Android 成品并核验交付'];s.nextAction=s.task.nextAction='以正式原生宿主与成品验收结果交付。';s.updatedAt=receipt.approvedAt;
S.save(c.acceptance,receipt);S.save(S.stateFile,s);
const gate=W.gate({root:S.root,phase:'package'});S.save(dir+'/package-gate.json',gate);console.log(JSON.stringify(gate));
