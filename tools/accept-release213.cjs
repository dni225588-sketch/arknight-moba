'use strict';

const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const S = require('./release-213.cjs');
const state = S.read(S.stateFile);
const candidate = state.candidate;
assert.equal(state.task.id, S.id);
assert.equal(candidate.source, S.source);
const receipt = S.read(candidate.acceptance);
assert.equal(state.task.status,'in_progress','Historical acceptance is immutable');
assert.equal(state.task.stage,'acceptance','Only an unapproved formal candidate can be accepted');
assert.equal(receipt.status,'draft');
assert.equal(candidate.formalRelease,true);
const fp = W.context(S.root,candidate).fp;

function evidence(name, kind='report') {
  const path = S.reports+'/'+name;
  if (kind==='report') {
    const report = S.read(path);
    assert.equal(report.passed,true,path);
    assert.equal(report.runtimeSHA256,fp.runtimeSHA256,path);
  }
  return {kind,path,sha256:W.fileHash(path),runtimeSHA256:fp.runtimeSHA256};
}

const assembly = evidence('assembly.json');
const rules = evidence('wall-rules.json');
const wallPaths = ['central','reported'].map(wall=>'training-'+wall+'/');
const training = wallPaths.flatMap(dir=>[
  evidence(dir+'result.json'),
  evidence(dir+'02-after-dash.png','image'),
  evidence(dir+'03-after-retreat.png','image')
]);
const perf = evidence('performance.json');
const lifecycle = evidence('hardware-lifecycle/report.json');
const compare = S.read(perf.path);
assert.equal(compare.criteria.allCandidateRunsClearTarget,true);
assert.equal(compare.after.length,2);
assert(compare.after.every(r=>r.data.renderer.includes('D3D11') && r.skirmish.combat.teams===2));
assert.equal(S.read(rules.path).cases.length,26);
const life = S.read(lifecycle.path);
assert.equal(life.rounds.length,3);
assert.equal(life.cancellation.afterClear.warmup.leases,0);
for (const row of receipt.cases) {
  if (row.phase==='deliver') continue;
  row.environment={device:row.device};
  if (row.category==='rules') {
    row.evidence=row.surface==='embedded-core'?[rules,...training]:[rules];
  } else if (row.category==='pc-performance') {
    Object.assign(row.environment,{renderer:'hardware',gpu:life.entry.gl.renderer,browser:life.browserVersion,backend:'D3D11'});
    row.evidence=row.surface==='resource-lifecycle'?[lifecycle]:[perf,evidence('hardware-a/report.json'),evidence('hardware-b/report.json')];
    if (row.surface==='opening-frame-time') row.evidence.push(evidence('hardware-b/normal-game.png','image'));
  } else {
    assert.equal(row.category,'platform');
    assert.equal(row.surface,'native-source');
    const native=evidence(row.target+'/native-source.json');
    assert.deepEqual(S.read(native.path).fingerprint,fp);
    row.evidence=[assembly,native];
  }
  row.status='passed';
}
for (const r of state.task.requirements) if (r.phase!=='deliver') r.status='verified';
receipt.status='approved';
receipt.approvedAt=new Date().toISOString();
receipt.limitations=['电脑性能以当前电脑、Edge D3D11 离线十人固定场景为限；多人集中首次施法仍有长帧，运行数据见 performance.json。','手机签名、升级与交付后的宿主测试单独记录；无安卓真机帧率或公网对局性能验收。'];
S.save(candidate.acceptance,receipt);
state.task.stage='package_ready';
state.task.remaining=['检查并交付双端正式包与源码','同步并核对 GitHub'];
state.task.nextAction=state.nextAction='构建 Windows 和安卓正式包，核对实际解包和升级；交付后同步 GitHub。';
state.updatedAt=new Date().toISOString();
S.save(S.stateFile,state);
const result=W.gate({root:S.root,phase:'package'});
S.save(S.reports+'/package-gate.json',result);
console.log(JSON.stringify(result));
