'use strict';
// Recompute the comparison from timestamp series. Diagnostic and pilot runs do
// not count towards either side. Keep individual runs visible alongside totals.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const dir = 'reports/perf217/bench';
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const hash = file => W.fileHash(path.join(root, file));
const round = n => Number(n.toFixed(1));
const median = values => {
  const sorted = [...values].sort((a,b) => a-b);
  const half = sorted.length >> 1;
  return round(sorted.length % 2 ? sorted[half] : (sorted[half-1] + sorted[half]) / 2);
};
const phases = ['opening', 'walking', 'skirmish'];
const reports = fs.readdirSync(path.join(root, dir), {withFileTypes:true})
  .filter(d => d.isDirectory()).map(d => dir + '/' + d.name + '/report.json')
  .filter(f => fs.existsSync(path.join(root, f))).map(f => ({file:f, data:read(f)}));
const harness = hash('tools/bench-map217.cjs'), fixture = hash('tools/warm214-skirmish.cjs');
let machine;
function collect(profile, tag) {
  const pointer = read('.local/' + profile + '/' + tag + '.json');
  const selected = reports.filter(({data}) => data.passed && !data.diagnosticOnly && data.style === profile &&
    data.runtimeSHA256 === pointer.fingerprint.runtimeSHA256 && data.harnessSHA256 === harness);
  assert(selected.length >= 2, 'Two completed runs required for ' + tag);
  const pooled = Object.fromEntries(phases.map(p => [p, {ms:[], triangles:[], calls:[]}]));
  const runs = [];
  for (const {file, data:r} of selected) {
    assert.equal(r.receiptSHA256, pointer.sourceSHA256);
    assert.equal(r.skirmishFixtureSHA256, fixture);
    assert(r.entry.local && !r.entry.online && r.entry.shaderChecks && r.combat.teams === 2 && r.combat.attackers >= 3 && r.combat.hits > 0);
    const env = {browser:r.browser, gpu:r.entry.gl, resolution:r.entry.resolution, pixelRatio:r.entry.pixelRatio, map:r.entry.map,
      scheme:r.entry.scheme, roster:r.entry.roster};
    if (!machine) machine = env;
    assert.deepEqual(env, machine);
    const raw = {};
    for (const p of phases) {
      const f = path.posix.join(path.posix.dirname(file), p + '.json');
      assert.equal(hash(f), r.stages[p].rawSHA256);
      const frames = read(f);
      assert.equal(frames.length - 1, r.stages[p].frames.n);
      for (let i = 1; i < frames.length; i++) {
        const dt = frames[i][0] - frames[i-1][0];
        assert(Number.isFinite(dt) && dt > 0);
        pooled[p].ms.push(dt);
        pooled[p].triangles.push(frames[i][3]);
        pooled[p].calls.push(frames[i][2]);
      }
      raw[p] = {p95Ms:round(r.stages[p].frames.p95), p99Ms:round(r.stages[p].frames.p99),
        medianTriangles:r.stages[p].triangles.p50,
        worstMs:round(r.stages[p].frames.max), over50:r.stages[p].frames.over50, over100:r.stages[p].frames.over100};
    }
    runs.push({label:r.label, entryMs:r.entryMs, menuMs:r.menuMs, pathDistance:round(r.stages.walking.pathDistance), hits:r.combat.hits,
      attackers:r.combat.attackers, report:file, sha256:hash(file), phases:raw});
  }
  const percentile = (sorted, q) => sorted[Math.max(0, Math.ceil(sorted.length*q)-1)];
  const summary = {};
  for (const [phase, {ms, triangles, calls}] of Object.entries(pooled)) {
    for (const serie of [ms, triangles, calls]) serie.sort((a,b) => a-b);
    const samples = runs.map(r => r.phases[phase]);
    summary[phase] = {frames:ms.length, seconds:round(ms.reduce((a,b)=>a+b,0)/1000),
      medianRunPeakMs:median(samples.map(s=>s.worstMs)), medianRunP95Ms:median(samples.map(s=>s.p95Ms)),
      medianRunOver100:median(samples.map(s=>s.over100)),
      p95Ms:round(percentile(ms,.95)), p99Ms:round(percentile(ms,.99)), worstMs:round(ms.at(-1)),
      over50:ms.filter(v=>v>50).length, over100:ms.filter(v=>v>100).length,
      medianDrawCalls:percentile(calls,.5), medianTriangles:percentile(triangles,.5)};
  }
  return {tag, runtimeSHA256:pointer.fingerprint.runtimeSHA256, medianEntryMs:median(runs.map(r=>r.entryMs)), summary, runs};
}
const [crown = 'c14', laterano = 'l6'] = process.argv.slice(2);
assert(/^c[1-9]\d*$/.test(crown) && /^l[1-9]\d*$/.test(laterano));
const profiles = {};
for (const [profile, before, after] of [['crown216','c12',crown],['laterano216','l4',laterano]]) {
  profiles[profile] = {before:collect(profile,before), after:collect(profile,after)};
}
const report = {schema:1, task:'PERF-217', harness, fixture, machine, profiles,
  method:'The harness verifies source bytes before injecting observers, roster and seed into the in-memory response. Frame percentiles pool all intervals. medianRun metrics weight each run equally. The first skirmish uses the ten-operator fixture. AI timing, caches and host load can vary.'};
const output = 'reports/perf217/comparison-' + crown + '-' + laterano + '.json';
fs.writeFileSync(path.join(root, output), JSON.stringify(report,null,2) + '\n');
console.log(output, hash(output));
