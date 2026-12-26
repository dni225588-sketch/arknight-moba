'use strict';

const fs=require('node:fs');
const assert=require('node:assert/strict');
const W=require('./workflow.cjs');
const S=require('./release-ray211.cjs');
const s=S.read(S.stateFile), c=s.candidate;
assert.equal(s.task.id,S.id);
assert.equal(c.source,S.source);
const ctx=W.context(S.root,c), receipt=S.read(c.acceptance);
const runtime=ctx.fp.runtimeSHA256;
function reference(relative,kind='report'){
  assert(relative.startsWith(S.reports+'/'));
  return {path:relative,sha256:S.hash(relative),kind,runtimeSHA256:runtime};
}
function report(name) {
  const ref=reference(S.reports+'/'+name), data=S.read(ref.path);
  assert.equal(data.passed,true,name);assert.equal(data.runtimeSHA256,runtime,name);
  return {ref,data};
}
const assembly=report('assembly.json'), battle=report('rules.json'), localRoom=report('local-room.json');
assert.equal(assembly.data.patchReversedExactly,true);assert.equal(assembly.data.serverCoreUnchanged,true);
assert.equal(assembly.data.embeddedCoreSHA256,S.read(S.base.source).embeddedCoreSHA256);
const devices={pc:report('hud/pc/rank-hud.json'),'mobile-simulated':report('hud/mobile/rank-hud.json')};
const visual=report('visual-review.json');
const recheck=report('skadi-regression.json');
const status=report('cleanup-scope.json');

for (const row of receipt.cases) {
  if(row.phase==='deliver') continue;
  const device=row.device;
  row.environment={device};
  row.evidence=[];
  switch (row.category) {
    case 'platform': {
      const native=report(row.target+'/native-source.json');
      assert.deepEqual(native.data.fingerprint,ctx.fp);
      row.evidence.push(native.ref,assembly.ref);
      break;
    }
    case 'rules':
      row.evidence.push(battle.ref,assembly.ref);
      if(row.surface==='rank-growth') row.evidence.push(devices.pc.ref,devices['mobile-simulated'].ref,recheck.ref);
      if(row.surface==='invalid-and-interrupted-input') row.evidence.push(localRoom.ref);
      break;
    case 'docs':
      row.evidence.push(status.ref);
      break;
    case 'ui-layout': {
      const {ref,data}=devices[device];
      assert.equal(data.rows.length,6);
      row.environment.renderer='software';
      row.environment.browser='Microsoft Edge / SwiftShader';
      row.evidence.push(ref);
      const reviewed=visual.data.views.find(v=>v.device===device&&v.theme===row.theme);
      assert(reviewed?.shots.length && reviewed.note);
      row.evidence.push(visual.ref);
      for(const pic of reviewed.shots) {
        const evidence=reference(pic.file,'image');
        assert.equal(evidence.sha256,pic.sha256);
        row.evidence.push(evidence);
      }
      if(row.surface!=='keyboard-and-touch') row.review={method:'visual',by:'Codex',note:reviewed.note};
      break;
    }
    default: throw Error('Unexpected matrix category '+row.category);
  }
  row.status='passed';
}
for(const req of s.task.requirements.filter(r=>r.phase!=='deliver')) req.status='verified';
receipt.status='approved';receipt.approvedAt=new Date().toISOString();
receipt.limitations=['电脑与横屏触控模拟均为软件渲染。真机、硬件性能及公网时延不在本次验收范围。'];
S.save(c.acceptance,receipt);
s.task.stage='package_ready';s.task.remaining=['生成两端成品，验签并验证正常入口','核对清理及桌面交付'];
s.task.nextAction=s.nextAction='进行原生打包与交付核验。';
S.save(S.stateFile,s);
const gate=W.gate({root:S.root,phase:'package'});
S.save(S.reports+'/package-gate.json',gate);
console.log(JSON.stringify(gate));
