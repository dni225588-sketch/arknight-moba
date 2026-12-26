'use strict';

// Recompute the PERF-218 comparison from unmodified PERF-217 benchmark runs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const dir = 'reports/perf217/bench';
const output = 'reports/perf218/comparison.json';
const absolute = file => path.join(root, file);
const read = file => fs.readFileSync(absolute(file), 'utf8');
const json = file => JSON.parse(read(file));
const hash = file => W.fileHash(absolute(file));
const harness = hash('tools/bench-map217.cjs'), fixture = hash('tools/warm214-skirmish.cjs');
assert.equal(harness, '276ab31613853823a94ecf8675c001c2b1bd455d891e0ba85cca219e0a515f56');
assert.equal(fixture, 'efd994dc7e12e6c56eaf5529f3405378bd53d1990cbe9a3b277b86725bee9619');
const script = read('tools/bench-map217.cjs');
const observer = script.slice(script.indexOf('function installBench() {'), script.indexOf('const anchor =')).trim();
const anchor = 'window.__EXPANSION.ready=true;';
const labels = fs.readdirSync(absolute(dir), {withFileTypes:true})
  .filter(d => d.isDirectory() && /^fx218-(c14|c15|l6|l7)-a[1-9]$/.test(d.name))
  .map(d => d.name).sort();
const phases = ['opening', 'walking', 'skirmish'];
const round = x => Number(x.toFixed(1));
const percentile = (sorted, q) => sorted[Math.ceil(sorted.length * q) - 1];
function median(values) {
  const sorted = values.slice().sort((a,b) => a-b);
  return round((sorted[Math.floor((sorted.length-1)/2)] + sorted[Math.floor(sorted.length/2)]) / 2);
}

const excluded = [];
let machine;
function checkEnvironment(r, state, profile) {
  assert.equal(state.style, profile);
  assert(state.local && !state.online && state.shaderChecks === true, r.label);
  assert(state.gl && !/software|swiftshader|llvmpipe|basic render/i.test(state.gl), r.label);
  assert.deepEqual(state.resolution, [1920,1080]);
  assert.equal(state.pixelRatio, 1);
  assert.equal(state.map, 'sanctuary-forest-185');
  assert.equal(state.scheme, 'ark');
  assert.deepEqual(state.roster, ['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai']);
  assert(r.browser && r.protocol && r.environment);
  const env = {browser:r.browser, gpu:state.gl, glVendor:state.glVendor, resolution:state.resolution,
    pixelRatio:state.pixelRatio, scheme:state.scheme, map:state.map, roster:state.roster,
    protocol:r.protocol, environment:r.environment};
  if (!machine) machine = env;
  assert.deepEqual(env, machine, 'Environment mismatch in ' + r.label);
}

function measure(label, phase, stage) {
  const file = dir + '/' + label + '/' + phase + '.json';
  const bytes = fs.readFileSync(absolute(file)), sha256 = W.sha(bytes);
  assert.equal(sha256, stage.rawSHA256, file);
  const rows = JSON.parse(bytes);
  assert(rows.length >= 20 && rows.every(row=>row.length===6 && row.every(Number.isFinite)), file);
  const frames = rows.slice(1).map((row,i)=>row[0]-rows[i][0]).sort((a,b)=>a-b);
  assert(frames[0] > 0, 'Non-increasing timestamps in ' + file);
  const stats = {n:frames.length, p50:percentile(frames,.5), p95:percentile(frames,.95), p99:percentile(frames,.99),
    max:frames.at(-1), over50:frames.filter(x=>x>50).length, over100:frames.filter(x=>x>100).length};
  assert.deepEqual(stats, stage.frames, 'Frame metrics differ from sample in ' + file);
  assert.equal(rows.at(-1)[0] - rows[0][0], stage.durationMs);
  if (phase === 'walking') {
    const distance = rows.slice(1).reduce((s,r,i)=>s+Math.hypot(r[4]-rows[i][4],r[5]-rows[i][5]),0);
    assert(distance > 3 && Math.abs(stage.pathDistance-distance) < 1e-6, file);
  }
  // Classify a long frame by when it started, not when it finally returned.
  const split = {};
  if (phase === 'skirmish') {
    const groups = {initial:[],remaining:[]};
    for (let i=0;i<rows.length-1;i++) {
      const key = rows[i][0]-rows[0][0]<1000 ? 'initial' : 'remaining';
      groups[key].push(rows[i+1][0]-rows[i][0]);
    }
    for (const [key,times] of Object.entries(groups)) {
      assert(times.length, file);
      times.sort((a,b)=>a-b);
      split[key] = {maxMs:round(times.at(-1)),p95Ms:round(percentile(times,.95)),over100:times.filter(t=>t>100).length};
    }
  }
  return {path:file, sha256, ...split, frames:stats.n, durationMs:round(stage.durationMs), worstMs:stats.max,
    p95Ms:stats.p95, p99Ms:round(stats.p99), over50:stats.over50, over100:stats.over100};
}

function collect(profile, tag, before) {
  const pointerPath = '.local/' + profile + '/' + tag + '.json';
  const pointer = json(pointerPath), ctx = W.context(root, pointer), source = ctx.meta;
  const id = before ? 'PERF-218' : 'PERF-217';
  assert.equal(pointer.source, 'docs/releases/' + id + '-' + tag + '-source.json');
  assert.equal(pointer.tag, tag);
  assert.equal(source.previewId, id);
  assert.equal(source.mapArt.id, profile);
  assert.equal(source.game, '.local/' + profile + '/' + tag + '/game');
  if (before) {
    assert.equal(source.inherited.sourceSHA256, before.sourceSHA256);
    for (const key of ['coreSHA256','configSHA256','solidsSHA256','mapSHA256','capability']) {
      assert.equal(ctx.fp[key], before.fingerprint[key], 'Rules changed in ' + tag);
    }
  }
  // Recover the exact ordinary benchmark payload. A diagnostic wrapper may
  // report the original harness SHA while injecting extra observers.
  const code = read(source.game + '/assets/' + source.runtime);
  assert.equal(W.sha(code), source.runtimeSHA256);
  assert.equal(code.split(anchor).length, 2);
  const payloadSHA256 = W.sha(code.replace(anchor, ()=>'(' + observer + ')();\n' + anchor));
  const runs = [];
  for (const label of labels.filter(x=>x.startsWith('fx218-' + tag + '-'))) {
    const file = dir + '/' + label + '/report.json';
    if (!fs.existsSync(absolute(file))) {excluded.push({label, reason:'no report'}); continue;}
    const bytes = fs.readFileSync(absolute(file)), sha256 = W.sha(bytes), r = JSON.parse(bytes);
    assert.equal(r.label, label);
    if (r.passed !== true || r.diagnosticOnly) {
      excluded.push({label, report:file, sha256, reason:r.diagnosticOnly?'diagnostic':'incomplete or failed'});
      continue;
    }
    assert.equal(r.task, 'PERF-217');
    assert.equal(r.style, profile);
    assert.equal(path.resolve(root, r.receipt), absolute(pointer.source));
    assert.equal(r.receiptSHA256, pointer.sourceSHA256);
    assert.equal(r.runtimeSHA256, source.runtimeSHA256);
    assert.equal(r.harnessSHA256, harness);
    assert.equal(r.skirmishFixtureSHA256, fixture);
    assert.equal(r.payloadSHA256, payloadSHA256, 'Unexpected instrumentation in ' + label);
    assert.deepEqual(r.errors, []);
    checkEnvironment(r, r.entry, profile);
    checkEnvironment(r, r.end, profile);
    assert(Number.isFinite(r.entryMs) && r.entryMs>0);
    assert(r.combat.teams===2 && r.combat.attackers>=3 && r.combat.hits>0, label);
    const screenshot = dir + '/' + label + '/match.png';
    assert.equal(hash(screenshot), r.screenshotSHA256, screenshot);
    runs.push({label, report:file, sha256, screenshot, screenshotSHA256:r.screenshotSHA256,
      entryMs:r.entryMs, menuMs:r.menuMs, pathDistance:round(r.stages.walking.pathDistance),
      hits:r.combat.hits, attackers:r.combat.attackers,
      phases:Object.fromEntries(phases.map(p=>[p,measure(label,p,r.stages[p])]))});
  }
  assert(runs.length>=2, 'Need two completed ordinary samples for ' + tag);
  const summary = {};
  for (const phase of phases) {
    const samples = runs.map(r=>r.phases[phase]);
    const total = key => samples.reduce((sum,s)=>sum+s[key],0);
    summary[phase] = {frames:total('frames'), seconds:round(total('durationMs')/1000),
      medianRunPeakMs:median(samples.map(s=>s.worstMs)), medianRunP95Ms:median(samples.map(s=>s.p95Ms)),
      worstMs:round(Math.max(...samples.map(s=>s.worstMs))),
      over50:total('over50'), over100:total('over100'), medianRunOver100:median(samples.map(s=>s.over100))};
    if (phase==='skirmish') for (const key of ['initial','remaining']) {
      summary[phase][key] = {
        medianRunPeakMs:median(samples.map(s=>s[key].maxMs)),
        medianRunP95Ms:median(samples.map(s=>s[key].p95Ms)),
        over100:samples.reduce((sum,s)=>sum+s[key].over100,0)
      };
    }
    for (const s of samples) {s.worstMs=round(s.worstMs); s.p95Ms=round(s.p95Ms);}
  }
  return {tag, source:pointer.source, sourceSHA256:pointer.sourceSHA256, fingerprint:ctx.fp,
    runtimeSHA256:source.runtimeSHA256, payloadSHA256, runCount:runs.length,
    medianEntryMs:median(runs.map(r=>r.entryMs)), summary, runs};
}

const profiles = {};
for (const [profile, oldTag, newTag] of [['crown216','c14','c15'],['laterano216','l6','l7']]) {
  const before = collect(profile, oldTag);
  profiles[profile] = {before, after:collect(profile, newTag, before)};
}
const result = {schema:1, task:'PERF-218', harness, fixture, machine, profiles, excluded,
  method:'Each run gets one vote in the medians. Raw timestamp differences determine frame times. Counts above 50 and 100 ms are totals across all included runs. AI timing, driver caches and host load may vary.'};
fs.mkdirSync(path.dirname(absolute(output)), {recursive:true});
fs.writeFileSync(absolute(output), JSON.stringify(result,null,2)+'\n');
console.log(output, hash(output));
