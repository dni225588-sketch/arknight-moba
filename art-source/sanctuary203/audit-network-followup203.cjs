'use strict';
// Static follow-up only; never launches a browser, starts a server or builds.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
const root = path.resolve(__dirname, '../..'), build = path.join(root, 'art-source/talulah202/runtime-preview/build');
const out = path.join(root, 'reports/talulah202/network-native-final');
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const names = ['runtime-05-d9750531659603f0d294.js', 'runtime-05-d91f0046d9617d899fea.js', 'runtime-05-29d36aa664991f7e8a0c.js'];
const sources = names.map(n => fs.readFileSync(path.join(build, 'assets', n), 'utf8'));
const section = (s, a, b, from = 0) => { const start = s.indexOf(a, from); assert(start >= 0, a); const end = s.indexOf(b, start + a.length); assert(end > start, b); return s.slice(start, end); };
function pieces(s) {
  const from = s.indexOf('function createTalulahNativeBridge202('); assert(from > 0);
  return {
    modelCalibration: section(s, 'function calibrateTalulahModel202(', 'function ensureTalulahCalibrated202('),
    ordinaryNativeScene: section(s, 'function createTalulahNativeScene202(', 'module.exports={createTalulahNativeScene202};'),
    nativePreload: section(s, 'function preload(){', ' function context(', from),
    nativeGroupDispose: section(s, 'function disposeNative(h)', ' function write(', from),
    nativeClear: section(s, 'function clear(){for(const h of [...groups])', ' function dispose(){', from),
    nativeDispose: section(s, 'function dispose(){if(disposed)return;clear();', ' return{create,update,destroy', from),
    eShieldCreation: section(s, "if(e.type==='wShield')", 'const h=fallback.create(e);', from)
  };
}
const parts = sources.map(pieces), compare = (a, b) => Object.fromEntries(Object.keys(a).map(k => [k, { identical: a[k] === b[k], beforeSHA: sha(a[k]), afterSHA: sha(b[k]) }]));
function shieldData(s) {
  const match = s.match(/window\.__TAL_NATIVE_ASSETS202=(\{[^;]+\});/); assert(match, 'native asset references');
  const refs = JSON.parse(match[1]), data = {};
  for (const kind of ['particles', 'ordinary']) {
    const d = JSON.parse(fs.readFileSync(path.join(build, refs[kind])));
    const key = kind === 'particles' ? 'oxi_skill_02_buff_01' : 'talulah|oxi_skill_02_buff_01';
    const effect = d.effects[key]; assert(effect, 'S2 source data');
    const renderers = kind === 'ordinary' ? effect.renderers : effect;
    const meshes = {}, materials = {};
    for (const r of renderers) {
      if (r.mesh) meshes[r.mesh] = d.meshes[r.mesh];
      if (kind === 'ordinary') materials[r.material] = d.materials[r.material];
    }
    data[kind] = { asset: refs[kind], effectSHA: sha(JSON.stringify(effect)), meshSHA: sha(JSON.stringify(meshes)), materialSHA: sha(JSON.stringify(materials)) };
  }
  return data;
}
const data = sources.map(shieldData), dataCompare = Object.fromEntries(['particles', 'ordinary'].map(k => [k, {
  tested: data[1][k], final: data[2][k], identical: ['effectSHA','meshSHA','materialSHA'].every(n => data[1][k][n] === data[2][k][n])
}]));
const successPath = path.join(out, 'report-second-optional-w-precondition-failed.json'), second = JSON.parse(fs.readFileSync(successPath));
assert.equal(second.runtime, names[1]); assert(second.remote && second.shield?.length === 2);
assert(second.shield.every(s => s.native.ready && s.errors.length === 0 && s.native.effects.some(e => e.key === 'oxi_skill_02_buff_01' && e.ordinaryRows === 4)));
const receipt = JSON.parse(fs.readFileSync(path.join(build, 'receipt.json'))); assert.equal(receipt.runtime, names[2]); assert.equal(sha(sources[2]), receipt.runtimeSHA);
const result = {
  generatedAt: new Date().toISOString(), staticOnly: true,
  runtimes: names.map((name, i) => ({ name, sha256: sha(sources[i]), bytes: Buffer.byteLength(sources[i]) })),
  actualD91Evidence: { file: successPath, overallRunPassed: second.passed, note: 'This run passed actual two-client model/preload/E delivery, then failed an optional W-learn test precondition before explicit pagehide audit. Do not relabel the whole run as passed.',
    remoteModel: second.remote, shield: second.shield, origin: second.origin, allyPrecondition: second.allyPrecondition,
    verified: ['both native preloads ready with no notes/errors at preload sampling', 'actual remote Talulah battle/walk model and scale calibration', 'actual authoritative E delivered to stationary allied human', 'both clients exposed E shield groups with two source layers and four native ordinary shield rows; sampled particle count was0'],
    nativeAllocationNotes: second.shield.map(s => ({hero:s.hero, notes:s.native.notes, fxErrors:s.errors})),
    nativeAllocationNoteLimit: 'Old d91 bridge reported native particle allocation actual0/expected2 during this run. fxError fields were empty and ordinary shield rows existed, but the run does not prove all original particle layers rendered. Final world-birth callback work must be checked independently.' },
  movingTargetEvidence: { file: path.join(out, 'report-third-moving-target-precondition-failed.json'),
    result: 'E command accepted, moving target was not within delivery radius at arrival, so no shield was created; no FX errors. Existing skill rule samples target position at cast and requires living ally within1.8 at arrival.' },
  latestAttempt: { file: path.join(out, 'report.json'), result: 'Remote view readiness precondition timed out; browser contexts and owned server closed in finally. No final-runtime pagehide counts were captured.' },
  historicalD975Cleanup: { runtime: names[0], kind: 'historical observation from prior tool output, not a recreated raw report',
    originalPath: path.join(out, 'report.json'), originalFileStillAvailable: false,
    note: 'The original successful d975 report used the same default report.json path and was overwritten by d91 attempts. Earlier observed two-client pagehide measurements were native systems/groups/source geometries/aliases/callbacks/audioActive all0, and foreground created1/disposed1/contextLost1. No new run is implied.' },
  d975ToD91: compare(parts[0], parts[1]), d91ToFinal: compare(parts[1], parts[2]), eShieldSourceData: dataCompare,
  finalRemotePagehideRetested: false,
  limits: ['Loopback, headless software PC rendering only. No physical mobile, internet latency, hardware FPS or cross-network claim.',
    'Static equality checks do not replace final live cleanup verification. Final bridge adds world-birth callbacks, so parent/FX final cleanup validation remains necessary.',
    'Optional remote W recast animation was not completed; local PC/mobile W animation is independently tested by FX agent.']
};
fs.writeFileSync(path.join(out, 'final-followup-static-audit.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ finalRuntime: receipt.runtime, finalSHA: receipt.runtimeSHA,
  d91ToFinal: Object.fromEntries(Object.entries(result.d91ToFinal).map(([k,v])=>[k,v.identical])),
  eShieldDataIdentical: Object.fromEntries(Object.entries(dataCompare).map(([k,v])=>[k,v.identical])),
  report: path.join(out,'final-followup-static-audit.json'), finalRemotePagehideRetested:false }));
